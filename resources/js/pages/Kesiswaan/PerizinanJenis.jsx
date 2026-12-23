import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, Eye, FileCheck2, FileText, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Input, Select, Switch, Textarea } from '../../components/ui';
import {
    patchPermissionTypeAfterMutation,
    setPermissionTypeDetailCache,
    setPermissionTypePageCache,
} from '../../store/slices/kesiswaanSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

const IMPACT_OPTIONS = [
    { value: 'Tidak Alpa (SICK)', label: 'Tidak Alpa (SICK)' },
    { value: 'Izin Resmi (EXCUSED)', label: 'Izin Resmi (EXCUSED)' },
    { value: 'Dikecualikan (OFFICIAL_DUTY)', label: 'Dikecualikan (OFFICIAL_DUTY)' },
    { value: 'Dispensasi Kelas (EXCUSED)', label: 'Dispensasi Kelas (EXCUSED)' },
];

export default function KesiswaanPerizinanJenis() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.kesiswaan.permissionTypeCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const { isLocked, runLocked } = useActionLock();

    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [detailRecord, setDetailRecord] = useState(null);
    const [detailExtra, setDetailExtra] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);

    const [form, setForm] = useState({
        code: '',
        name: '',
        attendance_impact: 'Izin Resmi (EXCUSED)',
        approver_role: 'Wali Kelas & Guru BK',
        description: '',
        requires_attachment: true,
        free_gate: true,
    });

    const listSeqRef = useRef(0);
    const detailSeqRef = useRef(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const cacheKey = `${statusFilter}|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
    const currentPageEntry = pagesCache[cacheKey] || null;
    const rows = currentPageEntry?.items || [];
    const meta = currentPageEntry?.meta || {
        current_page: page,
        per_page: perPage,
        total: 0,
        last_page: 1,
        from: null,
        to: null,
    };

    useEffect(() => {
        if (currentPageEntry) {
            setIsTableLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++listSeqRef.current;
        setIsTableLoading(true);

        const params = new URLSearchParams({
            status: statusFilter,
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/kesiswaan/perizinan/jenis/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat jenis perizinan.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setPermissionTypePageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat master jenis izin.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [statusFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const openDetailModal = async (row) => {
        const key = String(row.id);
        setDetailRecord(row);

        if (Object.hasOwn(detailsCache, key)) {
            setDetailExtra(detailsCache[key]);
            setIsDetailLoading(false);
            return;
        }

        setDetailExtra(null);
        const seq = ++detailSeqRef.current;
        setIsDetailLoading(true);

        try {
            const res = await fetch(`/kesiswaan/perizinan/jenis/${row.id}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat ketentuan izin.');
            const json = await res.json();
            if (seq !== detailSeqRef.current) return;
            const detail = json.data || {};
            dispatch(setPermissionTypeDetailCache({ id: row.id, detail }));
            setDetailExtra(detail);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat deskripsi jenis izin.');
        } finally {
            if (seq === detailSeqRef.current) {
                setIsDetailLoading(false);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const cleanCode = sanitizeCode(form.code, 30).toUpperCase().replace(/\s+/g, '_');
            const cleanName = sanitizeText(form.name, 120);
            if (!cleanCode || !cleanName) {
                toast.error('Kode dan nama jenis perizinan wajib diisi.');
                return;
            }

            try {
                const res = await fetch('/kesiswaan/perizinan/jenis', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        code: cleanCode,
                        name: cleanName,
                        attendance_impact: form.attendance_impact,
                        approver_role: sanitizeText(form.approver_role, 100) || 'Wali Kelas & Guru BK',
                        description: sanitizeText(form.description, 400) || 'Jenis izin resmi siswa SMK.',
                        requires_attachment: Boolean(form.requires_attachment),
                        free_gate: Boolean(form.free_gate),
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menyimpan jenis izin.');
                }

                dispatch(patchPermissionTypeAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setShowModal(false);
                setForm({
                    code: '',
                    name: '',
                    attendance_impact: 'Izin Resmi (EXCUSED)',
                    approver_role: 'Wali Kelas & Guru BK',
                    description: '',
                    requires_attachment: true,
                    free_gate: true,
                });
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menyimpan jenis izin.');
            }
        });
    };

    const handleToggleActive = (row) => {
        runLocked(async () => {
            try {
                const res = await fetch(`/kesiswaan/perizinan/jenis/${row.id}/toggle`, {
                    method: 'PATCH',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal memperbarui status.');

                dispatch(patchPermissionTypeAfterMutation({ summary: json.summary }));
                toast.info(json.message);
            } catch (err) {
                toast.error(err.message || 'Gagal memperbarui status.');
            }
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            try {
                const res = await fetch(`/kesiswaan/perizinan/jenis/${row.id}`, {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menghapus jenis izin.');
                }

                dispatch(patchPermissionTypeAfterMutation({ summary: json.summary, deletedId: row.id }));
                toast.warning(json.message);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus jenis izin.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kode & Jenis Perizinan',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-slate-100 border border-slate-200 text-slate-700">
                            {row.original.code}
                        </span>
                        <span className="font-semibold text-slate-900">{row.original.name}</span>
                    </div>
                ),
            },
            {
                header: 'Dampak Kehadiran & Gerbang',
                accessorKey: 'attendance_impact',
                cell: ({ row }) => (
                    <div className="space-y-1">
                        <Badge tone="blue" className="rounded-sm">{row.original.attendance_impact}</Badge>
                        <p className="text-[10px] text-slate-500">
                            {row.original.free_gate ? 'Otomatis Bebas Tap Gerbang' : 'Wajib Lapor Gerbang Manual'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Verifikator & Syarat Surat',
                accessorKey: 'approver_role',
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className="font-semibold text-slate-800">{row.original.approver_role}</p>
                        <p className="text-[11px] text-slate-500">
                            {row.original.requires_attachment ? 'Wajib lampiran surat/bukti' : 'Tanpa lampiran wajib'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Status',
                accessorKey: 'is_active',
                cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <Switch
                            checked={row.original.is_active}
                            onChange={() => handleToggleActive(row.original)}
                        />
                        <span className={`text-[11px] font-semibold ${row.original.is_active ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {row.original.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                    </div>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => openDetailModal(row.original)}>
                            Ketentuan
                        </Button>
                        <Button
                            variant="ghost"
                            size="xs"
                            leftIcon={Trash2}
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => handleDelete(row.original)}
                        >
                            Hapus
                        </Button>
                    </div>
                ),
            },
        ],
        [detailsCache],
    );

    const showKpiSkeleton = isTableLoading && !summary;

    return (
        <AppLayout
            title="Jenis Perizinan"
            breadcrumb={[{ label: 'Manajemen Perizinan', href: '/kesiswaan/perizinan' }, { label: 'Jenis Perizinan' }]}
        >
            <PageHeader
                variant="list"
                icon={FileCheck2}
                title="Master Jenis Perizinan"
                description="Konfigurasi kategori izin siswa, kewajiban surat bukti, pejabat verifikator, serta dampaknya terhadap status absensi gerbang dan mapel."
            />

            {showKpiSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-sm p-4 animate-pulse space-y-2.5">
                            <div className="h-3 w-28 bg-slate-200 rounded-sm" />
                            <div className="h-7 w-16 bg-slate-200 rounded-sm" />
                            <div className="h-3 w-36 bg-slate-100 rounded-sm" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="TOTAL JENIS IZIN" value={summary?.total_types ?? 0} unit="Kategori" subtitle="Master Perizinan Aktif" color="blue" icon={FileText} />
                    <StatCard title="KATEGORI AKTIF" value={summary?.active_count ?? 0} unit="Jenis" subtitle="Tersedia di form pengajuan" color="emerald" icon={CheckCircle2} />
                    <StatCard title="SINKRON BEBAS GERBANG" value={summary?.free_gate_count ?? 0} unit="Jenis" subtitle="Bebas alpa tap RFID otomatis" color="purple" icon={ShieldCheck} />
                    <StatCard title="WAJIB LAMPIRAN SURAT" value={summary?.attachment_count ?? 0} unit="Jenis" subtitle="Verifikasi dokumen pendukung" color="orange" icon={FileCheck2} />
                </div>
            )}

            <DataTable
                title="Daftar Jenis & Aturan Perizinan"
                subtitle="Jenis izin aktif langsung tampil di formulir pengajuan halaman Perizinan."
                loading={isTableLoading && !currentPageEntry}
                skeletonRows={perPage}
                serverSide
                serverMeta={meta}
                pageSize={perPage}
                onPageChange={(nextPage) => setPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                    setPerPage(clampNumber(nextSize, 10, 200, 10));
                    setPage(1);
                }}
                searchValue={searchInput}
                onSearchChange={setSearchInput}
                searchPlaceholder="Cari kode, nama jenis, verifikator..."
                preferenceKey="kesiswaan_perizinan_jenis"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="master-jenis-perizinan.csv"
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
                            { value: 'active', label: 'Aktif Saja' },
                            { value: 'inactive', label: 'Nonaktif' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        Tambah Jenis Perizinan
                    </Button>
                )}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title="Tambah Jenis Perizinan Baru"
                subtitle="Aturan akan langsung tersedia pada dropdown Pengajuan Perizinan."
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Kode Jenis Izin"
                            required
                            value={form.code}
                            onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                            placeholder="Contoh: PKL_INDUSTRI"
                        />
                        <Input
                            label="Nama Jenis Perizinan"
                            required
                            value={form.name}
                            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                            placeholder="Contoh: Izin Kunjungan Industri"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Dampak Presensi"
                            value={form.attendance_impact}
                            onChange={(e) => setForm((p) => ({ ...p, attendance_impact: e.target.value }))}
                            options={IMPACT_OPTIONS}
                        />
                        <Input
                            label="Pejabat Verifikator"
                            value={form.approver_role}
                            onChange={(e) => setForm((p) => ({ ...p, approver_role: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Deskripsi & Ketentuan"
                        rows={2}
                        value={form.description}
                        onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                        placeholder="Penjelasan syarat dan cakupan izin..."
                    />
                    <div className="space-y-2 p-3 rounded-sm bg-slate-50 border border-slate-200">
                        <Checkbox
                            label="Wajib melampirkan surat keterangan / dokumen pendukung"
                            checked={form.requires_attachment}
                            onChange={(e) => setForm((p) => ({ ...p, requires_attachment: e.target.checked }))}
                        />
                        <Checkbox
                            label="Otomatis Bebas Tap Gerbang & Sinkron Absensi Mapel"
                            checked={form.free_gate}
                            onChange={(e) => setForm((p) => ({ ...p, free_gate: e.target.checked }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Jenis Perizinan</Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(detailRecord)}
                onClose={() => setDetailRecord(null)}
                title={detailRecord ? `Ketentuan: ${detailRecord.name}` : 'Ketentuan Jenis Izin'}
            >
                {isDetailLoading ? (
                    <div className="space-y-2 animate-pulse py-3">
                        <div className="h-16 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
                    <div className="space-y-3 text-xs">
                        <Textarea label="Deskripsi & Ketentuan" readOnly rows={3} value={detailExtra?.description || '-'} />
                        <div className="flex justify-end pt-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setDetailRecord(null)}>Tutup</Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
