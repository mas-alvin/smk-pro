import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, CheckCircle2, Plus, Star, Trash2, Trophy } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select } from '../../components/ui';
import {
    patchPointTransactionAfterMutation,
    setPointTransactionPageCache,
} from '../../store/slices/kesiswaanSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function KesiswaanPrestasi() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.kesiswaan.pointTransactionCache || {});
    const pagesCache = cache.pages || {};
    const summary = cache.summaries?.PRESTASI || null;
    const categoryOptions = cache.categoryOptions?.PRESTASI || [];
    const studentOptions = cache.studentOptions || [];
    const { isLocked, runLocked } = useActionLock();

    const [campusFilter, setCampusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [showRecordModal, setShowRecordModal] = useState(false);
    const [form, setForm] = useState({
        person_id: '',
        category_id: '',
        points: 25,
        title: '',
        handler_name: 'Waka Kesiswaan',
        recorded_at: '2026-12-03',
    });

    const listSeqRef = useRef(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const cacheKey = `PRESTASI|${campusFilter}|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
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
            kind: 'PRESTASI',
            campus: campusFilter,
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/kesiswaan/poin/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat catatan prestasi.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setPointTransactionPageCache({
                        cacheKey,
                        kind: 'PRESTASI',
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        categoryOptions: json.category_options,
                        studentOptions: json.student_options,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat catatan prestasi.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [campusFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const openRecordModal = () => {
        const firstStudent = studentOptions[0];
        const firstCat = categoryOptions[0];
        setForm({
            person_id: firstStudent?.id ? String(firstStudent.id) : '',
            category_id: firstCat?.id ? String(firstCat.id) : '',
            points: firstCat?.default_points || 25,
            title: '',
            handler_name: 'Waka Kesiswaan',
            recorded_at: '2026-12-03',
        });
        setShowRecordModal(true);
    };

    const handleCategorySelect = (catId) => {
        const selected = categoryOptions.find((c) => String(c.id) === String(catId));
        setForm((prev) => ({
            ...prev,
            category_id: catId,
            points: selected ? selected.default_points : prev.points,
        }));
    };

    const handleCreateRecord = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const cleanTitle = sanitizeText(form.title, 200);
            if (!form.person_id || !cleanTitle) {
                toast.error('Siswa dan deskripsi prestasi wajib diisi.');
                return;
            }

            try {
                const res = await fetch('/kesiswaan/poin', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        person_id: Number(form.person_id),
                        kind: 'PRESTASI',
                        category_id: form.category_id ? Number(form.category_id) : null,
                        title: cleanTitle,
                        points: clampNumber(form.points, 1, 500, 25),
                        handler_name: sanitizeText(form.handler_name, 140) || 'Waka Kesiswaan',
                        recorded_at: form.recorded_at,
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal mencatat prestasi.');
                }

                dispatch(patchPointTransactionAfterMutation({ kind: 'PRESTASI', summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setShowRecordModal(false);
            } catch (err) {
                toast.error(err.message || 'Gagal menyimpan catatan prestasi.');
            }
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            try {
                const res = await fetch(`/kesiswaan/poin/${row.id}`, {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal menghapus catatan.');

                dispatch(patchPointTransactionAfterMutation({ kind: 'PRESTASI', summary: json.summary, deletedId: row.id }));
                toast.info(json.message);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus catatan.');
            }
        });
    };

    const comboboxStudentOptions = useMemo(
        () => studentOptions.map((s) => ({
            value: String(s.id),
            label: s.full_name,
            description: `${s.class_name} • Unit SMK ${s.unit_placement}`,
        })),
        [studentOptions],
    );

    const recordColumns = useMemo(
        () => [
            {
                header: 'Siswa & Kelas',
                accessorKey: 'student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.student_name}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.class_name} &bull; Unit SMK {row.original.unit_placement}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Kategori Prestasi',
                accessorKey: 'category_name',
                cell: ({ getValue }) => <Badge tone="blue">{getValue() || 'Prestasi Umum'}</Badge>,
            },
            {
                header: 'Deskripsi Prestasi',
                accessorKey: 'title',
                cell: ({ getValue }) => <span className="font-medium text-slate-800">{getValue()}</span>,
            },
            {
                header: 'Poin (+)',
                accessorKey: 'points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-emerald-700">+{getValue()} Poin</span>,
            },
            { header: 'Pembina / Pencatat', accessorKey: 'handler_name' },
            { header: 'Tanggal', accessorKey: 'recorded_at' },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="xs"
                        leftIcon={Trash2}
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => handleDelete(row.original)}
                    >
                        Hapus
                    </Button>
                ),
            },
        ],
        [],
    );

    const showKpiSkeleton = isTableLoading && !summary;

    return (
        <AppLayout
            title="Prestasi & Poin Positif"
            breadcrumb={[
                { label: 'Kesiswaan', href: '/kesiswaan/perizinan' },
                { label: 'Prestasi Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Trophy}
                title="Prestasi & Poin Apresiasi Siswa"
                description="Pencatatan capaian prestasi akademik, kompetensi kejuruan, serta sertifikasi tahfidz siswa."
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
                    <StatCard title="TOTAL CATATAN PRESTASI" value={summary?.total_records ?? 0} unit="Catatan" subtitle="Semester berjalan" color="emerald" icon={Trophy} />
                    <StatCard title="AKUMULASI POIN (+)" value={`+${summary?.total_points ?? 0}`} unit="Poin" subtitle="Terakumulasi di profil siswa" color="blue" icon={Star} />
                    <StatCard title="SISWA BERPRESTASI" value={summary?.unique_students ?? 0} unit="Siswa" subtitle="Memiliki catatan poin positif" color="purple" icon={Award} />
                    <StatCard title="STATUS VALIDASI" value="Terverifikasi" subtitle="Sinkron langsung rapor sikap" color="orange" icon={CheckCircle2} />
                </div>
            )}

            <DataTable
                title="Riwayat Prestasi & Poin Apresiasi Siswa"
                subtitle="Klik Catat Prestasi Siswa untuk menambahkan penghargaan dan poin kredit secara langsung."
                countLabel="Prestasi"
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
                searchPlaceholder="Cari nama siswa, prestasi, atau pembina..."
                preferenceKey="kesiswaan_prestasi_daftar"
                persistColumns
                data={rows}
                columns={recordColumns}
                exportFilename="prestasi-siswa.csv"
                filters={(
                    <Select
                        inlinePrefix="Unit SMK:"
                        size="sm"
                        value={campusFilter}
                        onChange={(e) => {
                            setCampusFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Unit' },
                            { value: 'Putra', label: 'Unit Putra' },
                            { value: 'Putri', label: 'Unit Putri' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openRecordModal}>
                        + Catat Prestasi Siswa
                    </Button>
                )}
            />

            <Modal
                open={showRecordModal}
                onClose={() => setShowRecordModal(false)}
                title="Catat Prestasi Siswa"
                subtitle="Poin prestasi akan otomatis ditambahkan ke saldo poin siswa pada periode berjalan."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleCreateRecord} className="space-y-3.5">
                    <Combobox
                        label="Pilih Siswa"
                        required
                        options={comboboxStudentOptions}
                        value={form.person_id}
                        onChange={(val) => setForm((p) => ({ ...p, person_id: val }))}
                        placeholder="Cari nama siswa..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kategori Prestasi"
                            value={form.category_id}
                            onChange={(e) => handleCategorySelect(e.target.value)}
                            options={categoryOptions.map((c) => ({
                                value: String(c.id),
                                label: `${c.name} (+${c.default_points})`,
                            }))}
                        />
                        <Input
                            label="Poin Apresiasi (+)"
                            type="number"
                            min={1}
                            max={500}
                            required
                            value={form.points}
                            onChange={(e) => setForm((p) => ({ ...p, points: e.target.value }))}
                        />
                    </div>
                    <Input
                        label="Deskripsi / Judul Prestasi"
                        required
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Contoh: Juara 2 LKS Desain Web Tingkat Kabupaten"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Pembina / Pencatat"
                            value={form.handler_name}
                            onChange={(e) => setForm((p) => ({ ...p, handler_name: e.target.value }))}
                        />
                        <Input
                            label="Tanggal"
                            type="date"
                            required
                            value={form.recorded_at}
                            onChange={(e) => setForm((p) => ({ ...p, recorded_at: e.target.value }))}
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setShowRecordModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Prestasi</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
