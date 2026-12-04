import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Select, Tabs, Textarea } from '../../components/ui';
import { useActionLock } from '../../utils/security';

export default function KesiswaanPersetujuanBk() {
    const { isLocked, runLocked } = useActionLock();
    const [activeTab, setActiveTab] = useState('pelanggaran');

    const [violStatus, setViolStatus] = useState('Menunggu BK');
    const [violSearch, setViolSearch] = useState('');
    const [violPage, setViolPage] = useState(1);
    const [violPerPage, setViolPerPage] = useState(10);
    const [violItems, setViolItems] = useState([]);
    const [violMeta, setViolMeta] = useState({ current_page: 1, last_page: 1, per_page: 10, total: 0 });
    const [violLoading, setViolLoading] = useState(false);

    const [permStatus, setPermStatus] = useState('SUBMITTED');
    const [permSearch, setPermSearch] = useState('');
    const [permPage, setPermPage] = useState(1);
    const [permPerPage, setPermPerPage] = useState(10);
    const [permItems, setPermItems] = useState([]);
    const [permMeta, setPermMeta] = useState({ current_page: 1, last_page: 1, per_page: 10, total: 0 });
    const [permLoading, setPermLoading] = useState(false);

    const [decisionModal, setDecisionModal] = useState(null); // { kind: 'violation'|'permission', row, decision: 'APPROVE'|'REJECT' }
    const [decisionNotes, setDecisionNotes] = useState('');

    const violSeqRef = useRef(0);
    const permSeqRef = useRef(0);

    const fetchViolations = useCallback(async () => {
        const seq = ++violSeqRef.current;
        setViolLoading(true);
        try {
            const params = new URLSearchParams({
                kind: 'PELANGGARAN',
                status: violStatus,
                page: String(violPage),
                per_page: String(violPerPage),
            });
            if (violSearch.trim()) params.set('search', violSearch.trim());
            const res = await fetch(`/kesiswaan/poin/records?${params.toString()}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat antrean pelanggaran.');
            const json = await res.json();
            if (seq !== violSeqRef.current) return;
            setViolItems(json.data || []);
            setViolMeta(json.meta || { current_page: violPage, last_page: 1, per_page: violPerPage, total: 0 });
        } catch (err) {
            toast.error(err.message || 'Gagal memuat pelanggaran.');
        } finally {
            if (seq === violSeqRef.current) setViolLoading(false);
        }
    }, [violStatus, violPage, violPerPage, violSearch]);

    const fetchPermissions = useCallback(async () => {
        const seq = ++permSeqRef.current;
        setPermLoading(true);
        try {
            const params = new URLSearchParams({
                status: permStatus,
                page: String(permPage),
                per_page: String(permPerPage),
            });
            if (permSearch.trim()) params.set('search', permSearch.trim());
            const res = await fetch(`/kesiswaan/perizinan/records?${params.toString()}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat antrean perizinan.');
            const json = await res.json();
            if (seq !== permSeqRef.current) return;
            setPermItems(json.data || []);
            setPermMeta(json.meta || { current_page: permPage, last_page: 1, per_page: permPerPage, total: 0 });
        } catch (err) {
            toast.error(err.message || 'Gagal memuat perizinan.');
        } finally {
            if (seq === permSeqRef.current) setPermLoading(false);
        }
    }, [permStatus, permPage, permPerPage, permSearch]);

    useEffect(() => {
        fetchViolations();
    }, [fetchViolations]);

    useEffect(() => {
        fetchPermissions();
    }, [fetchPermissions]);

    const handleConfirmDecision = (e) => {
        e.preventDefault();
        if (!decisionModal) return;
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const isViolation = decisionModal.kind === 'violation';
            const url = isViolation
                ? `/kesiswaan/poin/${decisionModal.row.id}/decision`
                : `/kesiswaan/perizinan/${decisionModal.row.id}/decision`;
            const body = isViolation
                ? { decision: decisionModal.decision, notes: decisionNotes.trim() || null }
                : { decision: decisionModal.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED', decision_notes: decisionNotes.trim() || null };

            const res = await fetch(url, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify(body),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal memproses keputusan BK.');
                return;
            }

            toast.success(json.message || 'Keputusan BK berhasil disimpan.');
            setDecisionModal(null);
            setDecisionNotes('');
            if (isViolation) {
                fetchViolations();
            } else {
                fetchPermissions();
            }
        });
    };

    const violationColumns = useMemo(
        () => [
            {
                header: 'Siswa & Kelas',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">{row.original.class_name || '-'} &bull; Unit SMK {row.original.unit_placement || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Pelanggaran',
                accessorKey: 'title',
                cell: ({ row }) => (
                    <div>
                        <div className="font-medium text-slate-800">{row.original.title}</div>
                        <div className="text-[11px] text-slate-400">{row.original.category_name || '-'} &bull; {row.original.recorded_at}</div>
                    </div>
                ),
            },
            {
                header: 'Poin',
                accessorKey: 'points',
                cell: ({ getValue }) => <Badge tone="rose">-{getValue()} Poin</Badge>,
            },
            {
                header: 'Status BK',
                accessorKey: 'status',
                cell: ({ getValue }) => {
                    const st = getValue();
                    const tone = st === 'Menunggu BK' ? 'amber' : st === 'Ditolak BK' ? 'rose' : 'emerald';
                    return <Badge tone={tone} dot>{st}</Badge>;
                },
            },
            {
                id: 'actions',
                header: 'Keputusan BK',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1.5">
                        <Button
                            variant="primary"
                            size="xs"
                            leftIcon={CheckCircle2}
                            onClick={() => {
                                setDecisionNotes(row.original.sanction || '');
                                setDecisionModal({ kind: 'violation', row: row.original, decision: 'APPROVE' });
                            }}
                        >
                            Setujui
                        </Button>
                        <Button
                            variant="danger"
                            size="xs"
                            leftIcon={XCircle}
                            onClick={() => {
                                setDecisionNotes('');
                                setDecisionModal({ kind: 'violation', row: row.original, decision: 'REJECT' });
                            }}
                        >
                            Tolak
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const permissionColumns = useMemo(
        () => [
            {
                header: 'Siswa / Pemohon',
                accessorKey: 'student_names',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_names || row.original.title}</div>
                        <div className="text-[11px] text-slate-400">{row.original.permission_code} &bull; {row.original.type_name || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Rentang Waktu',
                accessorKey: 'start_at',
                cell: ({ row }) => (
                    <div className="text-xs text-slate-700 font-mono">
                        {row.original.start_at} &rarr; {row.original.end_at}
                    </div>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => {
                    const st = getValue();
                    const tone = st === 'APPROVED' ? 'emerald' : st === 'REJECTED' ? 'rose' : 'amber';
                    return <Badge tone={tone} dot>{st}</Badge>;
                },
            },
            {
                id: 'actions',
                header: 'Keputusan BK',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1.5">
                        <Button
                            variant="primary"
                            size="xs"
                            leftIcon={CheckCircle2}
                            onClick={() => {
                                setDecisionNotes('');
                                setDecisionModal({ kind: 'permission', row: row.original, decision: 'APPROVE' });
                            }}
                        >
                            Setujui
                        </Button>
                        <Button
                            variant="danger"
                            size="xs"
                            leftIcon={XCircle}
                            onClick={() => {
                                setDecisionNotes('');
                                setDecisionModal({ kind: 'permission', row: row.original, decision: 'REJECT' });
                            }}
                        >
                            Tolak
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout
            title="Persetujuan BK"
            breadcrumb={[{ label: 'Kesiswaan & Kedisiplinan', href: '/kesiswaan/pelanggaran' }, { label: 'Persetujuan BK' }]}
        >
            <PageHeader
                variant="list"
                icon={ShieldCheck}
                title="Persetujuan Guru BK (Pelanggaran & Perizinan)"
                description="Verifikasi catatan pelanggaran dan pengajuan perizinan siswa. Data yang disetujui BK otomatis masuk ke histori siswa."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="PELANGGARAN ANTREAN" value={violMeta.total ?? 0} unit="Kasus" subtitle={`Filter: ${violStatus}`} color="orange" icon={ShieldAlert} />
                <StatCard title="PERIZINAN ANTREAN" value={permMeta.total ?? 0} unit="Izin" subtitle={`Filter: ${permStatus}`} color="blue" icon={Clock} />
                <StatCard title="HISTORI OTOMATIS" value="Aktif" unit="Sync" subtitle="Disetujui BK masuk profil siswa" color="emerald" icon={CheckCircle2} />
                <StatCard title="VERIFIKASI BK" value="2 Modul" subtitle="Pelanggaran & Perizinan Siswa" color="purple" icon={ShieldCheck} />
            </div>

            <Tabs
                activeKey={activeTab}
                onChange={setActiveTab}
                items={[
                    {
                        key: 'pelanggaran',
                        label: 'Persetujuan Pelanggaran',
                        badge: violStatus === 'Menunggu BK' ? violMeta.total : undefined,
                        content: (
                            <DataTable
                                title="Antrean Persetujuan Pelanggaran Siswa"
                                subtitle="Pelanggaran baru berstatus Menunggu BK dan baru masuk ke histori & poin siswa setelah disetujui BK."
                                searchPlaceholder="Cari nama siswa atau pelanggaran..."
                                data={violItems}
                                columns={violationColumns}
                                loading={violLoading}
                                serverSide
                                serverMeta={{
                                    currentPage: violMeta.current_page,
                                    lastPage: violMeta.last_page,
                                    perPage: violMeta.per_page,
                                    total: violMeta.total,
                                    searchValue: violSearch,
                                    onSearchChange: (val) => {
                                        setViolSearch(val);
                                        setViolPage(1);
                                    },
                                    onPageChange: (next) => setViolPage(next),
                                    onPerPageChange: (nextSize) => {
                                        setViolPerPage(nextSize);
                                        setViolPage(1);
                                    },
                                }}
                                preferenceKey="kesiswaan_persetujuan_bk_pelanggaran"
                                persistColumns
                                filters={(
                                    <Select
                                        inlinePrefix="Status:"
                                        size="sm"
                                        value={violStatus}
                                        onChange={(e) => {
                                            setViolStatus(e.target.value);
                                            setViolPage(1);
                                        }}
                                        options={[
                                            { value: 'Menunggu BK', label: 'Menunggu BK' },
                                            { value: 'Disetujui BK', label: 'Disetujui BK' },
                                            { value: 'Ditolak BK', label: 'Ditolak BK' },
                                            { value: 'all', label: 'Semua Status' },
                                        ]}
                                    />
                                )}
                                onResetFilters={() => {
                                    setViolStatus('Menunggu BK');
                                    setViolSearch('');
                                    setViolPage(1);
                                }}
                            />
                        ),
                    },
                    {
                        key: 'perizinan',
                        label: 'Persetujuan Perizinan',
                        badge: permStatus === 'SUBMITTED' ? permMeta.total : undefined,
                        content: (
                            <DataTable
                                title="Antrean Persetujuan Perizinan Siswa"
                                subtitle="Perizinan yang disetujui BK otomatis memblokir tap gerbang saat sakit/izin dan tercatat di histori siswa."
                                searchPlaceholder="Cari kode izin atau nama siswa..."
                                data={permItems}
                                columns={permissionColumns}
                                loading={permLoading}
                                serverSide
                                serverMeta={{
                                    currentPage: permMeta.current_page,
                                    lastPage: permMeta.last_page,
                                    perPage: permMeta.per_page,
                                    total: permMeta.total,
                                    searchValue: permSearch,
                                    onSearchChange: (val) => {
                                        setPermSearch(val);
                                        setPermPage(1);
                                    },
                                    onPageChange: (next) => setPermPage(next),
                                    onPerPageChange: (nextSize) => {
                                        setPermPerPage(nextSize);
                                        setPermPage(1);
                                    },
                                }}
                                preferenceKey="kesiswaan_persetujuan_bk_perizinan"
                                persistColumns
                                filters={(
                                    <Select
                                        inlinePrefix="Status:"
                                        size="sm"
                                        value={permStatus}
                                        onChange={(e) => {
                                            setPermStatus(e.target.value);
                                            setPermPage(1);
                                        }}
                                        options={[
                                            { value: 'SUBMITTED', label: 'SUBMITTED (Menunggu)' },
                                            { value: 'APPROVED', label: 'APPROVED (Disetujui)' },
                                            { value: 'REJECTED', label: 'REJECTED (Ditolak)' },
                                            { value: 'all', label: 'Semua Status' },
                                        ]}
                                    />
                                )}
                                onResetFilters={() => {
                                    setPermStatus('SUBMITTED');
                                    setPermSearch('');
                                    setPermPage(1);
                                }}
                            />
                        ),
                    },
                ]}
            />

            <Modal
                open={Boolean(decisionModal)}
                onClose={() => setDecisionModal(null)}
                title={`${decisionModal?.decision === 'APPROVE' ? 'Setujui' : 'Tolak'} ${decisionModal?.kind === 'violation' ? 'Pelanggaran' : 'Perizinan'} (BK)`}
                maxWidth="max-w-md"
            >
                <form onSubmit={handleConfirmDecision} className="space-y-3.5">
                    <div className="rounded-sm border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                        <div className="font-semibold text-slate-900">
                            {decisionModal?.kind === 'violation'
                                ? `${decisionModal?.row?.student_name} — ${decisionModal?.row?.title}`
                                : `${decisionModal?.row?.student_names || decisionModal?.row?.title}`}
                        </div>
                        <div className="text-slate-500">
                            Keputusan: <strong>{decisionModal?.decision === 'APPROVE' ? 'DISETUJUI BK' : 'DITOLAK BK'}</strong>
                        </div>
                    </div>

                    <Textarea
                        label={decisionModal?.kind === 'violation' ? 'Tindakan / Catatan Sanksi BK' : 'Catatan Keputusan BK (Opsional)'}
                        rows={3}
                        value={decisionNotes}
                        onChange={(e) => setDecisionNotes(e.target.value)}
                        placeholder="Tulis catatan pembinaan atau alasan keputusan..."
                    />

                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setDecisionModal(null)}>
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant={decisionModal?.decision === 'APPROVE' ? 'primary' : 'danger'}
                            size="sm"
                            loading={isLocked}
                        >
                            {decisionModal?.decision === 'APPROVE' ? 'Setujui Sekarang' : 'Tolak Sekarang'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
