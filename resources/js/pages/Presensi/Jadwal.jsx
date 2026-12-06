import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Clock, Edit3, Play, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Input, Select } from '../../components/ui';
import { invalidateRuleCache, setRulePageCache } from '../../store/slices/attendanceSlice';
import { useActionLock } from '../../utils/security';

export default function PresensiJadwal() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.attendance?.ruleCache?.pages || {});
    const summary = useSelector((state) => state.attendance?.ruleCache?.summary || {});

    const [personTypeFilter, setPersonTypeFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingRule, setEditingRule] = useState(null);
    const [simTime, setSimTime] = useState('06:55');
    const [simType, setSimType] = useState('CHECK_IN');
    const [form, setForm] = useState({
        rule_code: '',
        person_type: 'STUDENT',
        min_check_in: '06:30',
        on_time_end: '07:00',
        max_check_in: '07:30',
        min_check_out: '15:00',
        max_check_out: '17:30',
        night_curfew: '21:00',
        debounce_seconds: 15,
        status: 'ACTIVE',
        auto_alpha_enabled: true,
        auto_alpha_cron: '45 7 * * 1-6',
        curfew_check_enabled: false,
        curfew_cron: '15 21 * * *',
        notify_guardian_on_alpha: true,
    });

    const abortRef = useRef(null);
    const seqRef = useRef(0);

    const cacheKey = useMemo(() => `${personTypeFilter}|${page}|${perPage}|${searchQuery}`, [personTypeFilter, page, perPage, searchQuery]);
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
                person_type: personTypeFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/presensi/jadwal/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat aturan jam presensi.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setRulePageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat aturan jam presensi.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, personTypeFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchRules(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchRules]);

    const activeRule = items[0] || {
        min_check_in: '06:30:00',
        on_time_end: '07:00:00',
        max_check_in: '07:30:00',
        min_check_out: '15:00:00',
        max_check_out: '17:30:00',
    };

    const simResult = useMemo(() => {
        const t = `${simTime}:00`;
        if (simType === 'CHECK_IN') {
            if (t < activeRule.min_check_in) return { label: 'DITOLAK (Terlalu Pagi)', tone: 'rose' };
            if (t <= activeRule.on_time_end) return { label: 'VALID (Tepat Waktu)', tone: 'emerald' };
            if (t <= activeRule.max_check_in) return { label: 'VALID (Terlambat)', tone: 'amber' };
            return { label: 'DITOLAK (Melewati Batas Check-In)', tone: 'rose' };
        }
        if (t < activeRule.min_check_out) return { label: 'DITOLAK (Belum Jam Pulang)', tone: 'rose' };
        if (t <= activeRule.max_check_out) return { label: 'VALID (Check-Out Normal)', tone: 'emerald' };
        return { label: 'DITOLAK (Melewati Batas Check-Out)', tone: 'rose' };
    }, [simTime, simType, activeRule]);

    const openCreate = () => {
        setEditingRule(null);
        setForm({
            rule_code: '',
            person_type: 'STUDENT',
            min_check_in: '06:30',
            on_time_end: '07:00',
            max_check_in: '07:30',
            min_check_out: '15:00',
            max_check_out: '17:30',
            night_curfew: '21:00',
            debounce_seconds: 15,
            status: 'ACTIVE',
            auto_alpha_enabled: true,
            auto_alpha_cron: '45 7 * * 1-6',
            curfew_check_enabled: false,
            curfew_cron: '15 21 * * *',
            notify_guardian_on_alpha: true,
        });
        setModalOpen(true);
    };

    const openEdit = (row) => {
        setEditingRule(row);
        setForm({
            rule_code: row.rule_code,
            person_type: row.person_type,
            min_check_in: (row.min_check_in || '06:30:00').slice(0, 5),
            on_time_end: (row.on_time_end || '07:00:00').slice(0, 5),
            max_check_in: (row.max_check_in || '07:30:00').slice(0, 5),
            min_check_out: (row.min_check_out || '15:00:00').slice(0, 5),
            max_check_out: (row.max_check_out || '17:30:00').slice(0, 5),
            night_curfew: row.night_curfew ? row.night_curfew.slice(0, 5) : '',
            debounce_seconds: row.debounce_seconds ?? 15,
            status: row.status || 'ACTIVE',
            auto_alpha_enabled: Boolean(row.auto_alpha_enabled ?? true),
            auto_alpha_cron: row.auto_alpha_cron || '45 7 * * 1-6',
            curfew_check_enabled: Boolean(row.curfew_check_enabled ?? false),
            curfew_cron: row.curfew_cron || '15 21 * * *',
            notify_guardian_on_alpha: Boolean(row.notify_guardian_on_alpha ?? true),
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const url = editingRule ? `/presensi/jadwal/${editingRule.id}` : '/presensi/jadwal';
            const method = editingRule ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    ...form,
                    debounce_seconds: Number(form.debounce_seconds),
                    night_curfew: form.night_curfew || null,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan aturan jam presensi.');
                return;
            }
            dispatch(invalidateRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Aturan jam presensi disimpan.');
            setModalOpen(false);
            fetchRules(true);
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/jadwal/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus aturan.');
                return;
            }
            dispatch(invalidateRuleCache({ summary: json.summary }));
            toast.info(json.message || 'Aturan dihapus.');
            fetchRules(true);
        });
    };

    const handleRunCron = (rule = null) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const url = rule ? `/presensi/jadwal/${rule.id}/run-cron` : '/presensi/jadwal/run-cron';
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({ force: true }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menjalankan cronjob presensi.');
                return;
            }
            dispatch(invalidateRuleCache({ summary: json.summary }));
            toast.success(json.message || 'Cronjob presensi selesai dijalankan.');
            fetchRules(true);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kode & Target',
                accessorKey: 'rule_code',
                cell: ({ row }) => (
                    <div>
                        <div className="font-mono text-xs font-bold text-slate-900">{row.original.rule_code}</div>
                        <div className="text-[11px] text-slate-500">{row.original.person_type}</div>
                    </div>
                ),
            },
            {
                header: 'Jendela Check-In',
                accessorKey: 'min_check_in',
                cell: ({ row }) => (
                    <div className="text-xs text-slate-700 font-mono">
                        {row.original.min_check_in} &rarr; {row.original.on_time_end} (Max {row.original.max_check_in})
                    </div>
                ),
            },
            {
                header: 'Jendela Check-Out',
                accessorKey: 'min_check_out',
                cell: ({ row }) => (
                    <div className="text-xs text-slate-700 font-mono">
                        {row.original.min_check_out} – {row.original.max_check_out}
                    </div>
                ),
            },
            {
                header: 'Aturan Cronjob',
                accessorKey: 'auto_alpha_cron',
                cell: ({ row }) => (
                    <div className="space-y-1 text-[11px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge tone={row.original.auto_alpha_enabled ? 'emerald' : 'slate'}>
                                Alpa: {row.original.auto_alpha_enabled ? row.original.auto_alpha_cron || '45 7 * * 1-6' : 'Off'}
                            </Badge>
                            {row.original.curfew_check_enabled ? (
                                <Badge tone="purple">Malam: {row.original.curfew_cron || '15 21 * * *'}</Badge>
                            ) : null}
                        </div>
                        {row.original.last_cron_summary ? (
                            <p className="text-[10px] text-slate-400 font-mono">{row.original.last_cron_summary}</p>
                        ) : null}
                    </div>
                ),
            },
            {
                header: 'Debounce',
                accessorKey: 'debounce_seconds',
                cell: ({ getValue }) => <span className="text-xs font-semibold text-slate-600">{getValue()} detik</span>,
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => <Badge tone={getValue() === 'ACTIVE' ? 'emerald' : 'slate'}>{getValue()}</Badge>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Play} onClick={() => handleRunCron(row.original)}>
                            Jalankan
                        </Button>
                        <Button variant="ghost" size="xs" leftIcon={Edit3} onClick={() => openEdit(row.original)}>
                            Ubah
                        </Button>
                        <Button variant="ghost" size="xs" leftIcon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(row.original)}>
                            Hapus
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Jadwal Presensi & Jam" breadcrumb={[{ label: 'Gerbang RFID & Aturan', href: '/presensi/rfid' }, { label: 'Jadwal Presensi' }]}>
            <PageHeader
                variant="list"
                icon={Clock}
                title="Jadwal Presensi & Batas Jam Check-In / Check-Out"
                description="Pengaturan jendela waktu tap gerbang, toleransi keterlambatan, dan anti-duplikasi tap RFID."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="MINIMAL BUKA CHECK-IN" value={(activeRule.min_check_in || '06:30:00').slice(0, 5)} unit="WIB" subtitle="Pintu gerbang mulai menerima tap" color="blue" icon={Clock} />
                <StatCard title="BATAS TEPAT WAKTU" value={(activeRule.on_time_end || '07:00:00').slice(0, 5)} unit="WIB" subtitle="Lewat jam ini tercatat Terlambat" color="emerald" icon={CheckCircle2} />
                <StatCard title="BATAS MAKSIMAL CHECK-OUT" value={(activeRule.max_check_out || '17:30:00').slice(0, 5)} unit="WIB" subtitle="Batas akhir tap pulang" color="orange" icon={Clock} />
                <StatCard title="ATURAN AKTIF" value={`${summary.active_rules ?? 0}/${summary.total_rules ?? 0}`} unit="Aturan" subtitle="Sinkron ke terminal gerbang" color="purple" icon={ShieldCheck} />
            </div>

            <div className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Simulasi Uji Aturan Jam Presensi</h3>
                <div className="flex flex-wrap items-center gap-3">
                    <Select
                        value={simType}
                        onChange={(e) => setSimType(e.target.value)}
                        options={[
                            { value: 'CHECK_IN', label: 'Simulasi Check-In' },
                            { value: 'CHECK_OUT', label: 'Simulasi Check-Out' },
                        ]}
                        className="w-48"
                    />
                    <Input type="time" value={simTime} onChange={(e) => setSimTime(e.target.value)} className="w-36" />
                    <Badge tone={simResult.tone} dot>{simResult.label}</Badge>
                </div>
            </div>

            <DataTable
                title="Daftar Aturan Jam Presensi"
                subtitle="Aturan validasi tap masuk dan pulang berdasarkan kategori civitas."
                searchPlaceholder="Cari kode aturan..."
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
                preferenceKey="presensi_jadwal_columns"
                persistColumns
                exportFilename="aturan-jam-presensi.csv"
                filters={(
                    <Select
                        inlinePrefix="Target:"
                        size="sm"
                        value={personTypeFilter}
                        onChange={(e) => {
                            setPersonTypeFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua' },
                            { value: 'STUDENT', label: 'Siswa' },
                            { value: 'TEACHER', label: 'Guru' },
                            { value: 'STAFF', label: 'Staf' },
                        ]}
                    />
                )}
                actions={(
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" leftIcon={RefreshCw} onClick={() => handleRunCron(null)}>
                            Jalankan Semua Cron
                        </Button>
                        <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreate}>
                            Tambah Aturan Jam
                        </Button>
                    </div>
                )}
                onResetFilters={() => {
                    setPersonTypeFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingRule ? 'Ubah Aturan Jam Presensi' : 'Tambah Aturan Jam Presensi'} maxWidth="max-w-lg">
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="Kode Aturan" required value={form.rule_code} onChange={(e) => setForm((f) => ({ ...f, rule_code: e.target.value }))} />
                        <Select
                            label="Target Civitas"
                            value={form.person_type}
                            onChange={(e) => setForm((f) => ({ ...f, person_type: e.target.value }))}
                            options={[
                                { value: 'STUDENT', label: 'STUDENT' },
                                { value: 'TEACHER', label: 'TEACHER' },
                                { value: 'STAFF', label: 'STAFF' },
                            ]}
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <Input label="Min Check-In" type="time" required value={form.min_check_in} onChange={(e) => setForm((f) => ({ ...f, min_check_in: e.target.value }))} />
                        <Input label="Tepat Waktu" type="time" required value={form.on_time_end} onChange={(e) => setForm((f) => ({ ...f, on_time_end: e.target.value }))} />
                        <Input label="Max Check-In" type="time" required value={form.max_check_in} onChange={(e) => setForm((f) => ({ ...f, max_check_in: e.target.value }))} />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <Input label="Min Check-Out" type="time" required value={form.min_check_out} onChange={(e) => setForm((f) => ({ ...f, min_check_out: e.target.value }))} />
                        <Input label="Max Check-Out" type="time" required value={form.max_check_out} onChange={(e) => setForm((f) => ({ ...f, max_check_out: e.target.value }))} />
                        <Input label="Jam Malam" type="time" value={form.night_curfew} onChange={(e) => setForm((f) => ({ ...f, night_curfew: e.target.value }))} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Input label="Debounce (dtk)" type="number" min="1" required value={form.debounce_seconds} onChange={(e) => setForm((f) => ({ ...f, debounce_seconds: e.target.value }))} />
                        <Select
                            label="Status Aturan"
                            value={form.status}
                            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                            options={[
                                { value: 'ACTIVE', label: 'ACTIVE' },
                                { value: 'INACTIVE', label: 'INACTIVE' },
                            ]}
                        />
                    </div>
                    <div className="rounded-sm border border-slate-200 bg-slate-50/70 p-3 space-y-3">
                        <p className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                            Otomatisasi Cronjob (Artisan Schedule: <span className="font-mono text-emerald-700">presensi:run-cron</span>)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                            <Checkbox
                                label="Cutoff ALPA Otomatis"
                                checked={form.auto_alpha_enabled}
                                onChange={(e) => setForm((f) => ({ ...f, auto_alpha_enabled: e.target.checked }))}
                            />
                            <Input
                                label="Ekspresi Cron Cutoff Alpa"
                                value={form.auto_alpha_cron}
                                onChange={(e) => setForm((f) => ({ ...f, auto_alpha_cron: e.target.value }))}
                                placeholder="45 7 * * 1-6"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                            <Checkbox
                                label="Cek Jam Malam Asrama"
                                checked={form.curfew_check_enabled}
                                onChange={(e) => setForm((f) => ({ ...f, curfew_check_enabled: e.target.checked }))}
                            />
                            <Input
                                label="Ekspresi Cron Jam Malam"
                                value={form.curfew_cron}
                                onChange={(e) => setForm((f) => ({ ...f, curfew_cron: e.target.value }))}
                                placeholder="15 21 * * *"
                            />
                        </div>
                        <Checkbox
                            label="Antrekan Notifikasi WhatsApp Wali saat Cutoff Alpa"
                            checked={form.notify_guardian_on_alpha}
                            onChange={(e) => setForm((f) => ({ ...f, notify_guardian_on_alpha: e.target.checked }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
                        <Button type="submit">Simpan Aturan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
