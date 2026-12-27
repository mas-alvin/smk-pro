import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { ArrowRightLeft, Eye, GraduationCap, Plus, UserMinus, UserPlus } from 'lucide-react';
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
    addMutation,
    patchMutationAfterMutation,
    setMutationDetailCache,
    setMutationPageCache,
} from '../../../store/slices/civitasSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

const MUTATION_TYPE_LABELS = {
    MUTATION_IN: { label: 'Mutasi Masuk', tone: 'emerald' },
    MUTATION_OUT: { label: 'Mutasi Keluar', tone: 'amber' },
    INTERNAL_TRANSFER: { label: 'Pindah Rombel', tone: 'purple' },
};

const STATUS_LABELS = {
    PENDING: { label: 'Menunggu Pengesahan', tone: 'amber' },
    VERIFIED: { label: 'Terverifikasi & Aktif', tone: 'emerald' },
    COMPLETED: { label: 'Selesai', tone: 'blue' },
    REJECTED: { label: 'Ditolak', tone: 'rose' },
};

function getJakartaTodayIso() {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
}

const INITIAL_FORM = {
    mutation_type: 'MUTATION_IN',
    person_id: '',
    full_name: '',
    identity_number: '',
    unit_placement: 'Putra',
    target_class_id: '',
    external_school_name: '',
    certificate_number: '',
    effective_date: getJakartaTodayIso(),
    verification_status: 'VERIFIED',
    reason: '',
};

export default function CivitasSiswaMutasi() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.civitas.mutationCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const alumniHighlights = cache.alumniHighlights || [];
    const activeStudents = cache.activeStudentOptions || [];
    const classOptions = cache.classOptions || [];

    const { isLocked, runLocked } = useActionLock();

    const [typeFilter, setTypeFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(INITIAL_FORM);

    const [detailRecord, setDetailRecord] = useState(null);
    const [detailExtra, setDetailExtra] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);

    const listSeqRef = useRef(0);
    const detailSeqRef = useRef(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const cacheKey = `${typeFilter}|${debouncedSearch.toLowerCase()}|p${page}|n${perPage}`;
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
            type: typeFilter,
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });
        if (debouncedSearch) params.set('search', debouncedSearch);

        fetch(`/civitas/siswa/mutasi/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat riwayat mutasi siswa.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setMutationPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        alumniHighlights: json.alumni_highlights,
                        activeStudentOptions: json.active_student_options,
                        classOptions: json.class_options,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat riwayat mutasi siswa.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [typeFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const openCreateModal = () => {
        setForm({
            ...INITIAL_FORM,
            effective_date: getJakartaTodayIso(),
            person_id: activeStudents[0]?.id ? String(activeStudents[0].id) : '',
            target_class_id: classOptions[0]?.id ? String(classOptions[0].id) : '',
        });
        setShowModal(true);
    };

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
            const res = await fetch(`/civitas/siswa/mutasi/${row.id}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat detail mutasi.');
            const json = await res.json();
            if (seq !== detailSeqRef.current) return;
            const detail = json.data || {};
            dispatch(setMutationDetailCache({ id: row.id, detail }));
            setDetailExtra(detail);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail alasan mutasi.');
        } finally {
            if (seq === detailSeqRef.current) {
                setIsDetailLoading(false);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            if (form.mutation_type === 'MUTATION_IN' && !sanitizeText(form.full_name, 160)) {
                toast.error('Nama lengkap siswa wajib dipilih atau diisi.');
                return;
            }
            if (form.mutation_type !== 'MUTATION_IN' && !form.person_id) {
                toast.error('Silakan pilih siswa terlebih dahulu.');
                return;
            }

            const safeSchool = sanitizeText(form.external_school_name, 160);
            const safeCert = sanitizeCode(form.certificate_number, 80);
            const safeReason = sanitizeText(form.reason, 500);

            const payload = {
                mutation_type: form.mutation_type,
                person_id: form.mutation_type === 'MUTATION_IN' ? null : (form.person_id ? Number(form.person_id) : null),
                full_name: form.mutation_type === 'MUTATION_IN' ? sanitizeText(form.full_name, 160) : null,
                identity_number: form.mutation_type === 'MUTATION_IN' ? sanitizeCode(form.identity_number, 32) : null,
                unit_placement: form.unit_placement,
                target_class_id: form.mutation_type === 'MUTATION_OUT' ? null : (form.target_class_id ? Number(form.target_class_id) : null),
                external_school_name: form.mutation_type === 'INTERNAL_TRANSFER' ? null : safeSchool,
                certificate_number: safeCert || null,
                effective_date: form.effective_date,
                verification_status: form.verification_status,
                reason: safeReason || null,
            };

            try {
                const res = await fetch('/civitas/siswa/mutasi', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify(payload),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menyimpan catatan mutasi.');
                }

                // Sinkronkan riwayat state mutasi
                if (typeof addMutation === 'function' && json.data) {
                    dispatch(
                        addMutation({
                            id: json.data.id,
                            name: json.data.full_name,
                            nisn: json.data.identity_number,
                            type: MUTATION_TYPE_LABELS[json.data.mutation_type]?.label || json.data.mutation_type,
                            date: json.data.effective_date,
                            from_to: json.data.external_school_name || json.data.from_class_name || '-',
                            target_class: json.data.target_class_name || '-',
                            certificate_number: json.data.certificate_number || '-',
                            status: STATUS_LABELS[json.data.verification_status]?.label || json.data.verification_status,
                        }),
                    );
                }

                dispatch(patchMutationAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setShowModal(false);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat mencatat mutasi.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama Siswa',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.full_name || '-'}</div>
                        {row.original.identity_number ? (
                            <div className="text-[11px] font-mono text-slate-400">NISN {row.original.identity_number}</div>
                        ) : null}
                    </div>
                ),
            },
            {
                header: 'Jenis Mutasi',
                accessorKey: 'mutation_type',
                cell: ({ getValue }) => {
                    const info = MUTATION_TYPE_LABELS[getValue()] || { label: getValue(), tone: 'slate' };
                    return <Badge tone={info.tone}>{info.label}</Badge>;
                },
            },
            { header: 'Tanggal', accessorKey: 'effective_date' },
            {
                header: 'Asal / Tujuan',
                accessorKey: 'external_school_name',
                cell: ({ row }) => {
                    const m = row.original;
                    if (m.mutation_type === 'MUTATION_IN') {
                        return (
                            <div>
                                <div>Dari: {m.external_school_name || '-'}</div>
                                <div className="text-[11px] text-slate-400">Penempatan: {m.target_class_name || '-'}</div>
                            </div>
                        );
                    }
                    if (m.mutation_type === 'MUTATION_OUT') {
                        return (
                            <div>
                                <div>Ke: {m.external_school_name || '-'}</div>
                                <div className="text-[11px] text-slate-400">Asal: {m.from_class_name || '-'}</div>
                            </div>
                        );
                    }
                    return (
                        <div>
                            <div>Dari: {m.from_class_name || '-'}</div>
                            <div className="text-[11px] text-slate-400">Ke: {m.target_class_name || '-'}</div>
                        </div>
                    );
                },
            },
            {
                header: 'No. Surat',
                accessorKey: 'certificate_number',
                cell: ({ getValue }) => <span className="font-mono text-[11px] text-slate-600">{getValue() || '-'}</span>,
            },
            {
                header: 'Status',
                accessorKey: 'verification_status',
                cell: ({ getValue }) => {
                    const info = STATUS_LABELS[getValue()] || { label: getValue(), tone: 'blue' };
                    return <Badge tone={info.tone}>{info.label}</Badge>;
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button size="xs" variant="secondary" leftIcon={Eye} onClick={() => openDetailModal(row.original)}>
                        Detail
                    </Button>
                ),
            },
        ],
        [detailsCache],
    );

    const showKpiSkeleton = isTableLoading && !summary;

    return (
        <AppLayout
            title="Mutasi & Alumni"
            breadcrumb={[
                { label: 'Manajemen Siswa', href: '/civitas/siswa' },
                { label: 'Mutasi & Alumni' },
            ]}
        >
            <PageHeader
                variant="list"
                title="Mutasi & Alumni"
                description="Pencatatan mutasi masuk, mutasi keluar, perpindahan rombel unit SMK Putra/Putri, serta rekap kelulusan alumni."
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
                    <StatCard title="MUTASI MASUK" value={summary?.mutasi_masuk ?? 0} unit="Siswa" subtitle="Tahun ajaran aktif" color="emerald" icon={UserPlus} />
                    <StatCard title="MUTASI KELUAR" value={summary?.mutasi_keluar ?? 0} unit="Siswa" subtitle="Terbit surat pindah" color="orange" icon={UserMinus} />
                    <StatCard title="ALUMNI LULUS" value={summary?.alumni_lulus ?? 0} unit="Alumni" subtitle="Angkatan terdata" color="purple" icon={GraduationCap} />
                </div>
            )}

            <DataTable
                title="Riwayat Mutasi Siswa"
                subtitle="Verifikasi administrasi mutasi masuk, mutasi keluar, dan perpindahan rombel."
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
                searchPlaceholder="Cari nama siswa, sekolah tujuan, atau no. surat..."
                preferenceKey="civitas_siswa_mutasi"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="mutasi-siswa.csv"
                filters={(
                    <Select
                        inlinePrefix="Jenis:"
                        size="sm"
                        value={typeFilter}
                        onChange={(e) => {
                            setTypeFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Jenis' },
                            { value: 'MUTATION_IN', label: 'Mutasi Masuk' },
                            { value: 'MUTATION_OUT', label: 'Mutasi Keluar' },
                            { value: 'INTERNAL_TRANSFER', label: 'Pindah Rombel' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Catat Mutasi Siswa
                    </Button>
                )}
                onResetFilters={() => {
                    setTypeFilter('all');
                    setSearchInput('');
                    setPage(1);
                }}
            />

            {alumniHighlights.map((al) => (
                <div key={al.generation} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-2 text-xs">
                    <h3 className="font-bold text-slate-800 text-sm">{al.generation} ({al.total_graduated} Lulusan)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-600">
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Bekerja:</strong> {al.kerja}</div>
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Kuliah:</strong> {al.kuliah}</div>
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Wirausaha:</strong> {al.wirausaha}</div>
                    </div>
                </div>
            ))}

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title="Catat Mutasi Siswa"
                subtitle="Pencatatan Mutasi Masuk, Mutasi Keluar, atau Pindah Rombel internal SMK."
                maxWidth="max-w-xl"
            >
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Jenis Mutasi"
                            required
                            value={form.mutation_type}
                            onChange={(e) => setForm((p) => ({ ...p, mutation_type: e.target.value }))}
                            options={[
                                { value: 'MUTATION_IN', label: 'Mutasi Masuk (Pindahan Luar)' },
                                { value: 'MUTATION_OUT', label: 'Mutasi Keluar (Pindah Sekolah)' },
                                { value: 'INTERNAL_TRANSFER', label: 'Pindah Rombel Internal SMK' },
                            ]}
                        />
                        <Input
                            label="Tanggal Efektif"
                            type="date"
                            required
                            value={form.effective_date}
                            onChange={(e) => setForm((p) => ({ ...p, effective_date: e.target.value }))}
                        />
                    </div>

                    {form.mutation_type === 'MUTATION_IN' ? (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Combobox
                                    label="Nama Lengkap Siswa"
                                    required
                                    allowCustom
                                    placeholder="Pilih atau ketik nama lengkap siswa..."
                                    searchPlaceholder="Ketik nama siswa baru atau pilih..."
                                    value={form.full_name}
                                    onChange={(val) => {
                                        const matched = activeStudents.find((s) => s.full_name === val);
                                        setForm((p) => ({
                                            ...p,
                                            full_name: val,
                                            identity_number: matched?.identity_number || p.identity_number,
                                            unit_placement: matched?.unit_placement || p.unit_placement,
                                        }));
                                    }}
                                    options={activeStudents.map((s) => ({
                                        value: s.full_name,
                                        label: s.full_name,
                                        description: `${s.identity_number || '-'} • ${s.class_name || '-'}`,
                                    }))}
                                />
                                <Input
                                    label="NISN Siswa"
                                    value={form.identity_number}
                                    onChange={(e) => setForm((p) => ({ ...p, identity_number: e.target.value }))}
                                    placeholder="0089112233"
                                />
                            </div>
                            <Input
                                label="Sekolah Asal"
                                required
                                value={form.external_school_name}
                                onChange={(e) => setForm((p) => ({ ...p, external_school_name: e.target.value }))}
                                placeholder="Contoh: SMK Negeri 1 Pamekasan"
                            />
                        </>
                    ) : (
                        <>
                            <Combobox
                                label="Pilih Siswa Aktif"
                                required
                                placeholder="Cari nama siswa atau kelas..."
                                searchPlaceholder="Ketik nama siswa atau rombel..."
                                value={form.person_id}
                                onChange={(val) => setForm((p) => ({ ...p, person_id: val }))}
                                options={activeStudents.map((s) => ({
                                    value: String(s.id),
                                    label: s.full_name,
                                    description: `${s.class_name || '-'} • Unit SMK ${s.unit_placement || '-'}`,
                                }))}
                            />
                            {form.mutation_type === 'MUTATION_OUT' ? (
                                <Input
                                    label="Sekolah Tujuan"
                                    required
                                    value={form.external_school_name}
                                    onChange={(e) => setForm((p) => ({ ...p, external_school_name: e.target.value }))}
                                    placeholder="Contoh: SMK Negeri 2 Bangkalan"
                                />
                            ) : null}
                        </>
                    )}

                    {form.mutation_type !== 'MUTATION_OUT' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select
                                label="Unit Penempatan SMK"
                                required
                                value={form.unit_placement}
                                onChange={(e) => setForm((p) => ({ ...p, unit_placement: e.target.value }))}
                                options={[
                                    { value: 'Putra', label: 'Unit SMK Putra' },
                                    { value: 'Putri', label: 'Unit SMK Putri' },
                                ]}
                            />
                            <Select
                                label="Rombel / Kelas Tujuan"
                                required
                                value={form.target_class_id}
                                onChange={(e) => setForm((p) => ({ ...p, target_class_id: e.target.value }))}
                                options={classOptions.map((c) => ({
                                    value: String(c.id),
                                    label: c.class_name,
                                }))}
                            />
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Nomor Surat Pindah / SK"
                            value={form.certificate_number}
                            onChange={(e) => setForm((p) => ({ ...p, certificate_number: e.target.value }))}
                            placeholder="421.5/120/SMK-PRO/2026"
                        />
                        {form.mutation_type === 'MUTATION_IN' ? (
                            <Select
                                label="Status Verifikasi"
                                value={form.verification_status}
                                onChange={(e) => setForm((p) => ({ ...p, verification_status: e.target.value }))}
                                options={[
                                    { value: 'VERIFIED', label: 'Terverifikasi & Aktif' },
                                    { value: 'PENDING', label: 'Menunggu Surat Pengesahan' },
                                ]}
                            />
                        ) : (
                            <div className="flex items-end">
                                <div className="w-full px-3 py-2 rounded-sm bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                                    <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                    <span>Status siswa di direktori akan diperbarui otomatis.</span>
                                </div>
                            </div>
                        )}
                    </div>

                    <Textarea
                        label="Catatan Administrasi & Bebas Tanggungan"
                        rows={2}
                        value={form.reason}
                        onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                        placeholder="Lampirkan keterangan berkas Dapodik, perpustakaan, atau alasan mutasi..."
                    />

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                            Simpan Catatan Mutasi
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(detailRecord)}
                onClose={() => setDetailRecord(null)}
                title={`Detail Mutasi: ${detailRecord?.full_name || ''}`}
                maxWidth="max-w-lg"
            >
                {isDetailLoading ? (
                    <div className="space-y-3 animate-pulse py-3">
                        <div className="h-16 w-full bg-slate-100 rounded-sm" />
                        <div className="h-24 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
                    <div className="space-y-4 text-xs">
                        <Textarea
                            label="Alasan & Catatan Administrasi"
                            readOnly
                            rows={2}
                            value={detailExtra?.reason || '-'}
                        />

                        {Array.isArray(detailExtra?.statuses) && detailExtra.statuses.length > 0 ? (
                            <div className="border border-slate-200 rounded-sm overflow-hidden">
                                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                                    Riwayat Status Verifikasi
                                </div>
                                <div className="divide-y divide-slate-100">
                                    {detailExtra.statuses.map((st) => {
                                        const info = STATUS_LABELS[st.status] || { label: st.status, tone: 'slate' };
                                        return (
                                            <div key={st.id} className="px-3 py-2 flex items-start justify-between gap-3">
                                                <div>
                                                    <Badge tone={info.tone}>{info.label}</Badge>
                                                    <p className="text-slate-600 mt-1">{st.notes || '-'}</p>
                                                </div>
                                                <span className="text-[10px] text-slate-400 whitespace-nowrap">{st.changed_by_name || '-'}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        <div className="flex justify-end pt-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setDetailRecord(null)}>
                                Tutup
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
