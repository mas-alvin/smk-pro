import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Edit3, Info, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import Button from '../../../components/ui/Button';
import Combobox from '../../../components/ui/Combobox';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/Textarea';
import Badge from '../../../components/ui/Badge';
import {
    patchWaliBkAfterMutation,
    saveWaliPlotting,
    setWaliBkDetailCache,
    setWaliBkPageCache,
} from '../../../store/slices/civitasSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function CivitasGuruWaliBk() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.civitas.waliBkCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const classOptions = cache.classOptions || [];
    const yearOptions = cache.academicYearOptions || [];
    const teacherOptions = cache.teacherOptions || [];
    const { isLocked, runLocked } = useActionLock();

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(true);

    const [showModal, setShowModal] = useState(false);
    const [isEditLoading, setIsEditLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        class_id: '',
        academic_year_id: '',
        homeroom_person_id: '',
        counselor_person_id: '',
        sk_number: '',
        start_date: '2026-07-13',
        notes: '',
    });

    const listSeqRef = useRef(0);
    const editSeqRef = useRef(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const cacheKey = `${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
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
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/civitas/guru/wali-bk/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat daftar plotting wali kelas.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setWaliBkPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        classOptions: json.class_options,
                        academicYearOptions: json.academic_year_options,
                        teacherOptions: json.teacher_options,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat plotting wali kelas.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const openCreateModal = () => {
        const activeYear = yearOptions.find((y) => y.is_active) || yearOptions[0];
        setEditingId(null);
        setForm({
            class_id: classOptions[0]?.id ? String(classOptions[0].id) : '',
            academic_year_id: activeYear?.id ? String(activeYear.id) : '',
            homeroom_person_id: teacherOptions[0]?.id ? String(teacherOptions[0].id) : '',
            counselor_person_id: (teacherOptions[4] || teacherOptions[0])?.id ? String((teacherOptions[4] || teacherOptions[0]).id) : '',
            sk_number: `SK/WK/2026/${String((meta.total || 0) + 1).padStart(3, '0')}`,
            start_date: '2026-07-13',
            notes: '',
        });
        setIsEditLoading(false);
        setShowModal(true);
    };

    const openEditModal = async (row) => {
        const key = String(row.id);
        setEditingId(row.id);
        setShowModal(true);

        const baseForm = {
            class_id: String(row.class_id || ''),
            academic_year_id: String(row.academic_year_id || ''),
            homeroom_person_id: String(row.homeroom_person_id || ''),
            counselor_person_id: String(row.counselor_person_id || ''),
            sk_number: row.sk_number || '',
            start_date: row.start_date || '2026-07-13',
            notes: '',
        };

        if (Object.hasOwn(detailsCache, key)) {
            setForm({ ...baseForm, notes: detailsCache[key].notes || '' });
            setIsEditLoading(false);
            return;
        }

        setForm(baseForm);
        const seq = ++editSeqRef.current;
        setIsEditLoading(true);

        try {
            const res = await fetch(`/civitas/guru/wali-bk/${row.id}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat catatan plotting SK.');
            const json = await res.json();
            if (seq !== editSeqRef.current) return;
            const detail = json.data || {};
            dispatch(setWaliBkDetailCache({ id: row.id, detail }));
            setForm({ ...baseForm, notes: detail.notes || '' });
        } catch (err) {
            toast.error(err.message || 'Gagal memuat catatan SK.');
        } finally {
            if (seq === editSeqRef.current) {
                setIsEditLoading(false);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            if (!form.class_id || !form.homeroom_person_id || !form.counselor_person_id) {
                toast.error('Rombel, Wali Kelas, dan Konselor BK wajib dipilih.');
                return;
            }

            try {
                const res = await fetch('/civitas/guru/wali-bk', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        class_id: Number(form.class_id),
                        academic_year_id: Number(form.academic_year_id),
                        homeroom_person_id: Number(form.homeroom_person_id),
                        counselor_person_id: Number(form.counselor_person_id),
                        sk_number: sanitizeCode(form.sk_number, 80) || null,
                        start_date: form.start_date,
                        notes: sanitizeText(form.notes, 400) || null,
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menyimpan plotting wali kelas.');
                }

                if (typeof saveWaliPlotting === 'function' && json.data) {
                    dispatch(
                        saveWaliPlotting({
                            id: json.data.id,
                            class: json.data.class_name,
                            wali: json.data.homeroom_name,
                            bk: json.data.counselor_name,
                            sk_number: json.data.sk_number,
                            period: json.data.academic_year_name,
                            students: json.data.students_count,
                        }),
                    );
                }

                dispatch(patchWaliBkAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setShowModal(false);
            } catch (err) {
                toast.error(err.message || 'Gagal menyimpan plotting.');
            }
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            try {
                const res = await fetch(`/civitas/guru/wali-bk/${row.id}`, {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal menghapus plotting.');

                dispatch(patchWaliBkAfterMutation({ summary: json.summary, deletedId: row.id }));
                toast.warning(json.message);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus plotting.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Rombel / Kelas',
                accessorKey: 'class_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.class_name || '-'}</div>
                        <div className="text-[11px] font-mono text-slate-400">{row.original.sk_number || '-'}</div>
                    </div>
                ),
            },
            {
                header: 'Unit SMK',
                accessorKey: 'campus_unit',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Putri' ? 'purple' : 'blue'}>
                        {getValue() ? `Unit SMK ${getValue()}` : '-'}
                    </Badge>
                ),
            },
            {
                header: 'Wali Kelas Aktif',
                accessorKey: 'homeroom_name',
                cell: ({ getValue }) => <span className="font-medium text-slate-800">{getValue() || '-'}</span>,
            },
            { header: 'Konselor BK (Pembinaan)', accessorKey: 'counselor_name' },
            {
                header: 'Tahun Ajaran',
                accessorKey: 'academic_year_name',
                cell: ({ getValue }) => <span className="text-[11px] text-slate-500">{getValue() || '-'}</span>,
            },
            { header: 'Siswa', accessorKey: 'students_count', cell: ({ getValue }) => `${getValue() ?? 0} Siswa` },
            {
                header: 'Aksi',
                id: 'actions',
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => openEditModal(row.original)}
                            title="Ubah Plotting Wali Kelas"
                            className="p-1.5 rounded-sm border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-emerald-700 cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(row.original)}
                            title="Hapus Plotting"
                            className="p-1.5 rounded-sm border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ),
            },
        ],
        [detailsCache],
    );

    const showKpiSkeleton = isTableLoading && !summary;

    return (
        <AppLayout
            title="Wali Kelas & BK"
            breadcrumb={[
                { label: 'Manajemen Guru', href: '/civitas/guru' },
                { label: 'Wali Kelas & BK' },
            ]}
        >
            <PageHeader
                variant="list"
                title="Plotting Wali Kelas & Konselor BK"
                description="Penetapan wali kelas serta guru BK pendamping per rombel sebagai dasar scope akses kelas, eskalasi poin disiplin, dan konseling karir."
            />

            {showKpiSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[1, 2].map((idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-sm p-4 animate-pulse space-y-2.5">
                            <div className="h-3 w-36 bg-slate-200 rounded-sm" />
                            <div className="h-7 w-16 bg-slate-200 rounded-sm" />
                            <div className="h-3 w-44 bg-slate-100 rounded-sm" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <StatCard title="TOTAL WALI KELAS" value={summary?.total_wali_kelas ?? 0} unit="Rombel" subtitle="Terplot pada Unit SMK Putra & Putri" color="emerald" icon={Users} />
                    <StatCard title="KONSELOR BK AKTIF" value={summary?.total_konselor_bk ?? 0} unit="Konselor" subtitle="Eskalasi SP, Alpha berulang & karir" color="purple" icon={ShieldCheck} />
                </div>
            )}

            <DataTable
                title="Pemetaan Plotting Wali Kelas & Guru BK"
                subtitle="Wali Kelas mengelola presensi & izin tingkat awal kelasnya; Konselor BK menerima eskalasi jika poin pelanggaran/alpa melewati ambang batas."
                loading={isTableLoading}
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
                searchPlaceholder="Cari kelas, wali kelas, BK, atau no. SK..."
                preferenceKey="civitas_guru_wali_bk"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="plotting-wali-kelas-bk.csv"
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Plotting Wali Kelas
                    </Button>
                )}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? 'Ubah Plotting Wali Kelas & BK' : 'Plotting Wali Kelas & BK Baru'}
                subtitle="Menetapkan penanggung jawab rombel untuk periode tahun ajaran terpilih."
                maxWidth="max-w-lg"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-3">
                        <div className="h-9 w-full bg-slate-100 rounded-sm" />
                        <div className="h-20 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select
                                label="Rombel / Kelas"
                                required
                                value={form.class_id}
                                onChange={(e) => setForm((p) => ({ ...p, class_id: e.target.value }))}
                                options={classOptions.map((c) => ({
                                    value: String(c.id),
                                    label: `${c.class_name} (${c.campus_unit})`,
                                }))}
                            />
                            <Select
                                label="Tahun Ajaran"
                                required
                                value={form.academic_year_id}
                                onChange={(e) => setForm((p) => ({ ...p, academic_year_id: e.target.value }))}
                                options={yearOptions.map((y) => ({
                                    value: String(y.id),
                                    label: `${y.name}${y.is_active ? ' — Aktif' : ''}`,
                                }))}
                            />
                        </div>

                        <Combobox
                            label="Guru Wali Kelas"
                            required
                            placeholder="Pilih guru wali kelas..."
                            searchPlaceholder="Ketik nama guru atau unit..."
                            value={form.homeroom_person_id}
                            onChange={(val) => setForm((p) => ({ ...p, homeroom_person_id: val }))}
                            options={teacherOptions.map((t) => ({
                                value: String(t.id),
                                label: t.full_name,
                                description: `Unit SMK ${t.unit_placement || '-'}`,
                            }))}
                        />

                        <div className="space-y-1.5">
                            <Combobox
                                label="Konselor BK Pendamping"
                                required
                                placeholder="Pilih konselor BK..."
                                searchPlaceholder="Ketik nama guru BK atau unit..."
                                value={form.counselor_person_id}
                                onChange={(val) => setForm((p) => ({ ...p, counselor_person_id: val }))}
                                options={teacherOptions.map((t) => ({
                                    value: String(t.id),
                                    label: t.full_name,
                                    description: `Unit SMK ${t.unit_placement || '-'}`,
                                }))}
                            />
                            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span>Berfungsi menangani eskalasi pelanggaran berat/SP, siswa sering alpa, &amp; bimbingan karir rombel ini.</span>
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="No. SK Penetapan"
                                value={form.sk_number}
                                onChange={(e) => setForm((p) => ({ ...p, sk_number: e.target.value }))}
                                placeholder="SK/WK/2026/010"
                            />
                            <Input
                                label="Tanggal Mulai Berlaku"
                                type="date"
                                required
                                value={form.start_date}
                                onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
                            />
                        </div>

                        <Textarea
                            label="Catatan SK / Penugasan (Opsional)"
                            rows={2}
                            value={form.notes}
                            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                        />

                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Plotting</Button>
                        </div>
                    </form>
                )}
            </Modal>
        </AppLayout>
    );
}
