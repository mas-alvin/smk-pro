import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Eye, FolderPlus, Plus, ShieldAlert, Tag, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import {
    patchViolationCategoryAfterMutation,
    setViolationCategoryDetailCache,
    setViolationCategoryPageCache,
} from '../../store/slices/kesiswaanSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

const SEVERITY_TONE = {
    Ringan: 'amber',
    Sedang: 'purple',
    Berat: 'rose',
};

export default function KesiswaanPelanggaranKategori() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.kesiswaan.violationCategoryCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const { isLocked, runLocked } = useActionLock();

    const [severityFilter, setSeverityFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [detailRecord, setDetailRecord] = useState(null);
    const [detailExtra, setDetailExtra] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);
    const [catForm, setCatForm] = useState({
        name: '',
        severity: 'Ringan',
        default_points: 10,
        default_sanction: '',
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

    const cacheKey = `${severityFilter}|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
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
            severity: severityFilter,
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/kesiswaan/pelanggaran/kategori/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat kategori pelanggaran.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setViolationCategoryPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat kategori pelanggaran.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [severityFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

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
            const res = await fetch(`/kesiswaan/pelanggaran/kategori/${row.id}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat sanksi default.');
            const json = await res.json();
            if (seq !== detailSeqRef.current) return;
            dispatch(setViolationCategoryDetailCache({ id: row.id, detail: json.data }));
            setDetailExtra(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat sanksi kategori.');
        } finally {
            if (seq === detailSeqRef.current) {
                setIsDetailLoading(false);
            }
        }
    };

    const handleCreateCategory = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const cleanName = sanitizeText(catForm.name, 140);
            if (!cleanName) {
                toast.error('Nama kategori pelanggaran wajib diisi.');
                return;
            }

            try {
                const res = await fetch('/kesiswaan/pelanggaran/kategori', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        name: cleanName,
                        severity: catForm.severity,
                        default_points: clampNumber(catForm.default_points, 1, 500, 10),
                        default_sanction: sanitizeText(catForm.default_sanction, 400) || null,
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menambahkan kategori.');
                }

                dispatch(patchViolationCategoryAfterMutation({ summary: json.summary }));
                toast.success(json.message);
                setShowCategoryModal(false);
                setCatForm({ name: '', severity: 'Ringan', default_points: 10, default_sanction: '' });
            } catch (err) {
                toast.error(err.message || 'Gagal menyimpan kategori pelanggaran.');
            }
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            try {
                const res = await fetch(`/kesiswaan/pelanggaran/kategori/${row.id}`, {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menghapus kategori.');
                }

                dispatch(patchViolationCategoryAfterMutation({ summary: json.summary, deletedId: row.id }));
                toast.info(json.message);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus kategori.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Kategori Pelanggaran',
                accessorKey: 'name',
                cell: ({ getValue }) => <p className="font-semibold text-slate-900">{getValue()}</p>,
            },
            {
                header: 'Tingkat',
                accessorKey: 'severity',
                cell: ({ getValue }) => <Badge tone={SEVERITY_TONE[getValue()] || 'slate'}>{getValue()}</Badge>,
            },
            {
                header: 'Bobot Poin (-)',
                accessorKey: 'default_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()} Poin</span>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => openDetailModal(row.original)}>
                            Sanksi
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
            title="Kategori & Bobot Pelanggaran"
            breadcrumb={[
                { label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' },
                { label: 'Kategori & Bobot Pelanggaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Tag}
                title="Kategori & Bobot Poin Pelanggaran"
                description="Master kategori pelanggaran tata tertib, bobot pengurangan poin, serta rekomendasi sanksi pembinaan standar."
            />

            {showKpiSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[1, 2, 3].map((idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-sm p-4 animate-pulse space-y-2.5">
                            <div className="h-3 w-28 bg-slate-200 rounded-sm" />
                            <div className="h-7 w-16 bg-slate-200 rounded-sm" />
                            <div className="h-3 w-36 bg-slate-100 rounded-sm" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard title="TOTAL KATEGORI" value={summary?.total_categories ?? 0} unit="Kategori" subtitle="Ringan, Sedang & Berat" color="blue" icon={Tag} />
                    <StatCard title="PELANGGARAN BERAT" value={summary?.heavy_count ?? 0} unit="Kategori" subtitle="Memerlukan SP / Pemanggilan Wali" color="orange" icon={ShieldAlert} />
                    <StatCard title="BOBOT TERTINGGI" value={`-${summary?.max_weight ?? 0}`} unit="Poin" subtitle="Pengurangan poin per pelanggaran" color="purple" icon={FolderPlus} />
                </div>
            )}

            <DataTable
                title="Master Kategori & Bobot Pelanggaran"
                subtitle="Standar bobot poin pengurang otomatis saat pencatatan kasus pelanggaran siswa."
                countLabel="Kategori"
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
                searchPlaceholder="Cari nama kategori pelanggaran..."
                preferenceKey="kesiswaan_pelanggaran_kategori"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="kategori-pelanggaran.csv"
                filters={(
                    <Select
                        inlinePrefix="Tingkat:"
                        size="sm"
                        value={severityFilter}
                        onChange={(e) => {
                            setSeverityFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Tingkat' },
                            { value: 'Ringan', label: 'Ringan' },
                            { value: 'Sedang', label: 'Sedang' },
                            { value: 'Berat', label: 'Berat' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowCategoryModal(true)}>
                        Tambah Kategori Pelanggaran
                    </Button>
                )}
            />

            <Modal
                open={showCategoryModal}
                onClose={() => setShowCategoryModal(false)}
                title="Tambah Kategori Pelanggaran Baru"
                subtitle="Kategori dan bobot poin pengurang otomatis tampil di modal Catat Pelanggaran Siswa."
            >
                <form onSubmit={handleCreateCategory} className="space-y-4">
                    <Input
                        label="Nama Kategori Pelanggaran"
                        required
                        value={catForm.name}
                        onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Merusak Fasilitas Lab Kejuruan"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Tingkat Pelanggaran"
                            value={catForm.severity}
                            onChange={(e) => setCatForm((p) => ({ ...p, severity: e.target.value }))}
                            options={[
                                { value: 'Ringan', label: 'Ringan' },
                                { value: 'Sedang', label: 'Sedang' },
                                { value: 'Berat', label: 'Berat' },
                            ]}
                        />
                        <Input
                            label="Bobot Pengurangan Poin (-)"
                            type="number"
                            min={1}
                            max={500}
                            value={catForm.default_points}
                            onChange={(e) => setCatForm((p) => ({ ...p, default_points: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Sanksi / Pembinaan Default"
                        rows={2}
                        value={catForm.default_sanction}
                        onChange={(e) => setCatForm((p) => ({ ...p, default_sanction: e.target.value }))}
                        placeholder="Contoh: Pembinaan BK & ganti rugi perbaikan sarana"
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setShowCategoryModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Kategori</Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(detailRecord)}
                onClose={() => setDetailRecord(null)}
                title={detailRecord ? `Sanksi Default: ${detailRecord.name}` : 'Sanksi Default'}
            >
                {isDetailLoading ? (
                    <div className="h-16 bg-slate-100 animate-pulse rounded-sm" />
                ) : (
                    <div className="space-y-3 text-xs">
                        <Textarea label="Rekomendasi Sanksi Pembinaan" readOnly rows={3} value={detailExtra?.default_sanction || '-'} />
                        <div className="flex justify-end pt-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setDetailRecord(null)}>Tutup</Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
