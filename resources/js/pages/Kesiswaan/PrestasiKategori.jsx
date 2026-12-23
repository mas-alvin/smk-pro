import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, Eye, Plus, Star, Trash2, Trophy } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import {
    patchAchievementCategoryAfterMutation,
    setAchievementCategoryDetailCache,
    setAchievementCategoryPageCache,
} from '../../store/slices/kesiswaanSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function KesiswaanPrestasiKategori() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.kesiswaan.achievementCategoryCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const { isLocked, runLocked } = useActionLock();

    const [levelFilter, setLevelFilter] = useState('all');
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
        level: 'Sekolah',
        default_points: 25,
        description: '',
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

    const cacheKey = `${levelFilter}|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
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
            level: levelFilter,
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/kesiswaan/prestasi/kategori/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat kategori prestasi.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setAchievementCategoryPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat kategori prestasi.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [levelFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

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
            const res = await fetch(`/kesiswaan/prestasi/kategori/${row.id}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat deskripsi kategori.');
            const json = await res.json();
            if (seq !== detailSeqRef.current) return;
            dispatch(setAchievementCategoryDetailCache({ id: row.id, detail: json.data }));
            setDetailExtra(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat deskripsi kategori.');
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
                toast.error('Nama kategori prestasi wajib diisi.');
                return;
            }

            try {
                const res = await fetch('/kesiswaan/prestasi/kategori', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        name: cleanName,
                        level: catForm.level,
                        default_points: clampNumber(catForm.default_points, 1, 500, 25),
                        description: sanitizeText(catForm.description, 400) || null,
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menambahkan kategori.');
                }

                dispatch(patchAchievementCategoryAfterMutation({ summary: json.summary }));
                toast.success(json.message);
                setShowCategoryModal(false);
                setCatForm({ name: '', level: 'Sekolah', default_points: 25, description: '' });
            } catch (err) {
                toast.error(err.message || 'Gagal menyimpan kategori prestasi.');
            }
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            try {
                const res = await fetch(`/kesiswaan/prestasi/kategori/${row.id}`, {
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

                dispatch(patchAchievementCategoryAfterMutation({ summary: json.summary, deletedId: row.id }));
                toast.info(json.message);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus kategori.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama Kategori Prestasi',
                accessorKey: 'name',
                cell: ({ getValue }) => <p className="font-semibold text-slate-900">{getValue()}</p>,
            },
            {
                header: 'Tingkat / Cakupan',
                accessorKey: 'level',
                cell: ({ getValue }) => <Badge tone="purple">{getValue()}</Badge>,
            },
            {
                header: 'Bobot Poin Default',
                accessorKey: 'default_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-emerald-700">+{getValue()} Poin</span>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => openDetailModal(row.original)}>
                            Deskripsi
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
            title="Kategori Prestasi"
            breadcrumb={[
                { label: 'Manajemen Prestasi', href: '/kesiswaan/prestasi' },
                { label: 'Kategori Prestasi' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Award}
                title="Kategori & Bobot Poin Prestasi"
                description="Kelola daftar kategori penghargaan dan bobot poin (+Poin) bawaan yang digunakan saat mencatat prestasi siswa."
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
                    <StatCard title="TOTAL KATEGORI AKTIF" value={summary?.total_categories ?? 0} unit="Kategori" subtitle="Tersedia pada form catat prestasi" color="purple" icon={Award} />
                    <StatCard title="BOBOT TERTINGGI" value={`+${summary?.max_weight ?? 0}`} unit="Poin" subtitle="Capaian tingkat provinsi/nasional" color="emerald" icon={Trophy} />
                    <StatCard title="SKEMA PENILAIAN" value="Kredit (+)" subtitle="Terintegrasi rapor sikap & beasiswa" color="blue" icon={Star} />
                </div>
            )}

            <DataTable
                title="Katalog Kategori & Bobot Poin Prestasi"
                subtitle="Tambahkan atau sesuaikan kategori prestasi resmi sekolah."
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
                searchPlaceholder="Cari kategori prestasi..."
                preferenceKey="kesiswaan_prestasi_kategori"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="kategori-prestasi.csv"
                filters={(
                    <Select
                        inlinePrefix="Tingkat:"
                        size="sm"
                        value={levelFilter}
                        onChange={(e) => {
                            setLevelFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Tingkat' },
                            { value: 'Sekolah', label: 'Sekolah' },
                            { value: 'Lembaga', label: 'Lembaga' },
                            { value: 'Kabupaten', label: 'Kabupaten' },
                            { value: 'Provinsi / Nasional', label: 'Provinsi / Nasional' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowCategoryModal(true)}>
                        + Tambah Kategori Prestasi
                    </Button>
                )}
            />

            <Modal
                open={showCategoryModal}
                onClose={() => setShowCategoryModal(false)}
                title="Tambah Kategori Prestasi Baru"
                subtitle="Kategori dan bobot poin default akan langsung muncul pada form pencatatan prestasi."
            >
                <form onSubmit={handleCreateCategory} className="space-y-4">
                    <Input
                        label="Nama Kategori Prestasi"
                        required
                        value={catForm.name}
                        onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Inovasi Produk Bisnis Digital"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Tingkat / Cakupan"
                            value={catForm.level}
                            onChange={(e) => setCatForm((p) => ({ ...p, level: e.target.value }))}
                            options={[
                                { value: 'Sekolah', label: 'Sekolah' },
                                { value: 'Lembaga', label: 'Lembaga' },
                                { value: 'Kabupaten', label: 'Kabupaten' },
                                { value: 'Provinsi / Nasional', label: 'Provinsi / Nasional' },
                            ]}
                        />
                        <Input
                            label="Bobot Poin Default (+)"
                            type="number"
                            min={1}
                            max={500}
                            value={catForm.default_points}
                            onChange={(e) => setCatForm((p) => ({ ...p, default_points: e.target.value }))}
                        />
                    </div>
                    <Textarea
                        label="Deskripsi / Ketentuan"
                        rows={2}
                        value={catForm.description}
                        onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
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
                title={detailRecord ? `Ketentuan: ${detailRecord.name}` : 'Deskripsi Kategori'}
            >
                {isDetailLoading ? (
                    <div className="h-16 bg-slate-100 animate-pulse rounded-sm" />
                ) : (
                    <div className="space-y-3 text-xs">
                        <Textarea label="Deskripsi / Ketentuan" readOnly rows={3} value={detailExtra?.description || '-'} />
                        <div className="flex justify-end pt-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setDetailRecord(null)}>Tutup</Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
