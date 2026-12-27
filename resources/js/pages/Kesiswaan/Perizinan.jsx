import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, CheckCircle2, Clock, ExternalLink, Eye, FileText, Paperclip, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Combobox, Input, Select, Textarea } from '../../components/ui';
import {
    patchPermissionAfterMutation,
    setPermissionDetailCache,
    setPermissionPageCache,
} from '../../store/slices/kesiswaanSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function getJakartaTodayIso() {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
}

const STATUS_DISPLAY = {
    APPROVED: { label: 'Disetujui', tone: 'emerald' },
    REJECTED: { label: 'Ditolak', tone: 'rose' },
    SUBMITTED: { label: 'Menunggu', tone: 'amber' },
    DRAFT: { label: 'Draf', tone: 'slate' },
};

export default function KesiswaanPerizinan() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.kesiswaan.permissionCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const typeOptions = cache.typeOptions || [];
    const studentOptions = cache.studentOptions || [];
    const { isLocked, runLocked } = useActionLock();

    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [selectedItem, setSelectedItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);
    const [syncDecisionGate, setSyncDecisionGate] = useState(true);
    const [decisionNotes, setDecisionNotes] = useState('');

    const [showAddModal, setShowAddModal] = useState(false);
    const [form, setForm] = useState(() => {
        const todayIso = getJakartaTodayIso();
        return {
            person_ids: [],
            permission_type_id: '',
            title: '',
            start_at: `${todayIso}T07:30`,
            end_at: `${todayIso}T15:30`,
            scope_type: 'FULL_DAY',
            reason: '',
            free_gate: true,
            attachment: null,
        };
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

        fetch(`/kesiswaan/perizinan/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat daftar perizinan.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setPermissionPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        typeOptions: json.type_options,
                        studentOptions: json.student_options,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat perizinan siswa.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [statusFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    useEffect(() => {
        if (!showAddModal) return;
        setForm((prev) => {
            const next = { ...prev };
            let changed = false;
            if (!prev.permission_type_id && typeOptions.length > 0) {
                next.permission_type_id = String(typeOptions[0].id);
                next.free_gate = Boolean(typeOptions[0].free_gate);
                changed = true;
            }
            if (prev.person_ids.length === 0 && studentOptions.length > 0 && !prev._touchedStudents) {
                next.person_ids = [Number(studentOptions[0].id)];
                changed = true;
            }
            return changed ? next : prev;
        });
    }, [showAddModal, typeOptions, studentOptions]);

    const openAddModal = () => {
        const todayIso = getJakartaTodayIso();
        const defaultStudentId = studentOptions[0]?.id ? Number(studentOptions[0].id) : null;
        const defaultType = typeOptions[0];
        setForm({
            person_ids: defaultStudentId ? [defaultStudentId] : [],
            _touchedStudents: false,
            permission_type_id: defaultType?.id ? String(defaultType.id) : '',
            title: '',
            start_at: `${todayIso}T07:30`,
            end_at: `${todayIso}T15:30`,
            scope_type: 'FULL_DAY',
            reason: '',
            free_gate: defaultType ? Boolean(defaultType.free_gate) : true,
            attachment: null,
        });
        setShowAddModal(true);
    };

    const openDetailModal = async (item) => {
        const key = String(item.id);
        setSelectedItem(item);
        setSyncDecisionGate(Boolean(item.free_gate));
        setDecisionNotes('');

        if (Object.hasOwn(detailsCache, key)) {
            setSelectedDetail(detailsCache[key]);
            setIsDetailLoading(false);
            return;
        }

        setSelectedDetail(null);
        const seq = ++detailSeqRef.current;
        setIsDetailLoading(true);

        try {
            const res = await fetch(`/kesiswaan/perizinan/${item.id}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat detail izin.');
            const json = await res.json();
            if (seq !== detailSeqRef.current) return;
            const detail = json.data || {};
            dispatch(setPermissionDetailCache({ id: item.id, detail }));
            setSelectedDetail(detail);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail alasan izin.');
        } finally {
            if (seq === detailSeqRef.current) {
                setIsDetailLoading(false);
            }
        }
    };

    const handleStudentsChange = (selectedIdStrings) => {
        const nextIds = Array.from(
            new Set((Array.isArray(selectedIdStrings) ? selectedIdStrings : []).map(Number).filter((id) => id > 0)),
        );
        setForm((prev) => ({
            ...prev,
            _touchedStudents: true,
            person_ids: nextIds,
        }));
    };

    const removeStudentFromPermissionList = (numId) => {
        setForm((prev) => ({
            ...prev,
            _touchedStudents: true,
            person_ids: prev.person_ids.filter((id) => id !== numId),
        }));
    };

    const handleCreatePermission = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const cleanReason = sanitizeText(form.reason, 500);
            if (form.person_ids.length === 0) {
                toast.error('Silakan pilih minimal satu siswa terlebih dahulu.');
                return;
            }
            if (!form.permission_type_id) {
                toast.error('Silakan pilih jenis perizinan.');
                return;
            }
            if (!cleanReason) {
                toast.error('Silakan isi alasan atau keterangan izin.');
                return;
            }

            try {
                let res;
                if (form.attachment) {
                    const fd = new FormData();
                    fd.append('permission_type_id', String(Number(form.permission_type_id)));
                    form.person_ids.forEach((pid) => fd.append('person_ids[]', String(pid)));
                    if (sanitizeText(form.title, 160)) {
                        fd.append('title', sanitizeText(form.title, 160));
                    }
                    fd.append('start_at', form.start_at);
                    fd.append('end_at', form.end_at);
                    fd.append('scope_type', form.scope_type);
                    fd.append('free_gate', form.free_gate ? '1' : '0');
                    fd.append('reason', cleanReason);
                    fd.append('attachment', form.attachment);
                    res = await fetch('/kesiswaan/perizinan', {
                        method: 'POST',
                        headers: {
                            Accept: 'application/json',
                            'X-CSRF-TOKEN': getCsrfToken(),
                        },
                        body: fd,
                    });
                } else {
                    res = await fetch('/kesiswaan/perizinan', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                            'X-CSRF-TOKEN': getCsrfToken(),
                        },
                        body: JSON.stringify({
                            permission_type_id: Number(form.permission_type_id),
                            person_ids: form.person_ids,
                            title: sanitizeText(form.title, 160) || null,
                            start_at: form.start_at,
                            end_at: form.end_at,
                            scope_type: form.scope_type,
                            free_gate: Boolean(form.free_gate),
                            reason: cleanReason,
                        }),
                    });
                }
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menyimpan pengajuan izin.');
                }

                dispatch(patchPermissionAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setForm((prev) => ({ ...prev, attachment: null }));
                setShowAddModal(false);
            } catch (err) {
                toast.error(err.message || 'Terjadi kesalahan saat menyimpan izin.');
            }
        });
    };

    const handleDecision = (status) => {
        if (!selectedItem) return;
        runLocked(async () => {
            try {
                const res = await fetch(`/kesiswaan/perizinan/${selectedItem.id}/decide`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        status,
                        free_gate: status === 'APPROVED' ? Boolean(syncDecisionGate) : false,
                        notes: sanitizeText(decisionNotes, 300) || null,
                    }),
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal memproses keputusan izin.');

                dispatch(patchPermissionAfterMutation({ summary: json.summary, detail: json.detail }));
                if (status === 'APPROVED') {
                    toast.success(json.message);
                } else {
                    toast.error(json.message);
                }
                setSelectedItem(null);
            } catch (err) {
                toast.error(err.message || 'Gagal memperbarui status izin.');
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

    const columns = useMemo(
        () => [
            {
                header: 'Kode Izin',
                accessorKey: 'permission_code',
                cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span>,
            },
            {
                header: 'Siswa & Kelas',
                accessorKey: 'primary_student_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">
                            {row.original.primary_student_name}
                            {row.original.persons_count > 1 ? (
                                <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                                    +{row.original.persons_count - 1} lainnya
                                </span>
                            ) : null}
                        </div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.primary_class_name} &bull; Unit SMK {row.original.primary_unit_placement}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Jenis & Waktu',
                accessorKey: 'type_name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-medium text-slate-800">{row.original.type_name}</div>
                        <div className="text-[11px] text-slate-400">
                            {row.original.start_at} &ndash; {row.original.end_at}
                        </div>
                    </div>
                ),
            },
            {
                header: 'Dampak Presensi',
                accessorKey: 'attendance_impact',
                cell: ({ getValue }) => <span className="text-[11px] font-medium text-emerald-700">{getValue()}</span>,
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => {
                    const info = STATUS_DISPLAY[getValue()] || { label: getValue(), tone: 'slate' };
                    return <Badge tone={info.tone} dot>{info.label}</Badge>;
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <Button variant="ghost" size="xs" leftIcon={Eye} onClick={() => openDetailModal(row.original)}>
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
            title="Perizinan"
            breadcrumb={[{ label: 'Manajemen Perizinan', href: '/kesiswaan/perizinan' }, { label: 'Perizinan' }]}
        >
            <PageHeader
                variant="list"
                icon={FileText}
                title="Manajemen Perizinan Siswa"
                description="Pengajuan sakit, izin keluarga, tugas luar, serta dispensasi tap gerbang yang otomatis tersinkron ke absensi mapel."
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
                    <StatCard title="TOTAL PENGAJUAN" value={summary?.total_requests ?? 0} unit="Izin" subtitle="Semester berjalan" color="blue" icon={FileText} />
                    <StatCard title="DISETUJUI" value={summary?.approved_count ?? 0} unit="Izin" subtitle="Bebas Alpa RFID & Mapel" color="emerald" icon={CheckCircle2} />
                    <StatCard title="MENUNGGU APPROVAL" value={summary?.pending_count ?? 0} unit="Pengajuan" subtitle="Perlu verifikasi wali/kesiswaan" color="orange" icon={Clock} />
                    <StatCard title="TUGAS LUAR & DISPENSASI" value={summary?.duty_count ?? 0} unit="Izin" subtitle="Lomba, Piket & Dispensasi" color="purple" icon={Briefcase} />
                </div>
            )}

            <DataTable
                title="Daftar Pengajuan Izin & Tugas Luar"
                subtitle="Tambahkan pengajuan izin baru atau verifikasi izin yang masuk agar tersinkron ke gerbang RFID."
                countLabel="Pengajuan"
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
                searchPlaceholder="Cari nama siswa, kode izin, atau judul..."
                preferenceKey="kesiswaan_perizinan_daftar"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="perizinan-siswa.csv"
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
                            { value: 'APPROVED', label: 'Disetujui' },
                            { value: 'SUBMITTED', label: 'Menunggu' },
                            { value: 'REJECTED', label: 'Ditolak' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openAddModal}>
                        + Tambah Perizinan
                    </Button>
                )}
                onResetFilters={() => {
                    setStatusFilter('all');
                    setSearchInput('');
                    setPage(1);
                }}
            />

            <Modal
                open={showAddModal}
                onClose={() => setShowAddModal(false)}
                title="Tambah Pengajuan Perizinan Siswa"
                subtitle="Mendukung izin perorangan maupun rombongan agar otomatis terbaca pada absensi mapel & gate."
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleCreatePermission} className="space-y-3.5">
                    <Combobox
                        label="Siswa yang Mengajukan Izin"
                        required
                        multiple
                        options={comboboxStudentOptions}
                        value={form.person_ids.map(String)}
                        onChange={handleStudentsChange}
                        placeholder="Cari & pilih satu atau lebih siswa..."
                        searchPlaceholder="Ketik nama siswa atau rombel..."
                    />

                    {form.person_ids.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {form.person_ids.map((pid) => {
                                const found = studentOptions.find((s) => s.id === pid);
                                return (
                                    <span key={pid} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                                        {found?.full_name || `Siswa #${pid}`}
                                        <button
                                            type="button"
                                            onClick={() => removeStudentFromPermissionList(pid)}
                                            className="text-emerald-600 hover:text-rose-600 font-bold cursor-pointer"
                                        >
                                            &times;
                                        </button>
                                    </span>
                                );
                            })}
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Jenis Perizinan"
                            required
                            placeholder="Pilih jenis perizinan..."
                            value={form.permission_type_id}
                            onChange={(e) => {
                                const picked = typeOptions.find((t) => String(t.id) === e.target.value);
                                setForm((p) => ({
                                    ...p,
                                    permission_type_id: e.target.value,
                                    free_gate: picked ? Boolean(picked.free_gate) : p.free_gate,
                                }));
                            }}
                            options={typeOptions.map((t) => ({ value: String(t.id), label: t.name }))}
                        />
                        <Select
                            label="Cakupan Waktu"
                            value={form.scope_type}
                            onChange={(e) => setForm((p) => ({ ...p, scope_type: e.target.value }))}
                            options={[
                                { value: 'FULL_DAY', label: 'Seharian Penuh' },
                                { value: 'PARTIAL_HOURS', label: 'Jam Pelajaran Tertentu' },
                            ]}
                        />
                    </div>

                    <Input
                        label="Judul Singkat Izin (Opsional)"
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Misal: Delegasi LKS Web Technologies"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Waktu Mulai"
                            type="datetime-local"
                            required
                            value={form.start_at}
                            onChange={(e) => setForm((p) => ({ ...p, start_at: e.target.value }))}
                        />
                        <Input
                            label="Waktu Selesai"
                            type="datetime-local"
                            required
                            value={form.end_at}
                            onChange={(e) => setForm((p) => ({ ...p, end_at: e.target.value }))}
                        />
                    </div>

                    <Textarea
                        label="Alasan / Keterangan Izin"
                        required
                        value={form.reason}
                        onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                        placeholder="Contoh: Sakit demam dengan surat keterangan istirahat 2 hari..."
                    />

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Lampiran Surat / Bukti Pendukung (Opsional, JPG/PNG/PDF maks. 5MB)
                        </label>
                        <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                setForm((p) => ({ ...p, attachment: file }));
                            }}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border file:border-slate-200 file:bg-slate-50 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-100 cursor-pointer border border-slate-200 rounded-sm p-1.5 bg-white"
                        />
                        {form.attachment ? (
                            <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-700">
                                <span className="truncate">Dipilih: {form.attachment.name}</span>
                                <button
                                    type="button"
                                    onClick={() => setForm((p) => ({ ...p, attachment: null }))}
                                    className="text-rose-600 hover:underline font-medium ml-2 cursor-pointer"
                                >
                                    Hapus
                                </button>
                            </div>
                        ) : null}
                    </div>

                    <div className="p-2.5 rounded-sm bg-slate-50 border border-slate-200">
                        <Checkbox
                            label="Bebas Alpa Tap Gerbang & Sinkron Otomatis ke Absensi Mapel"
                            checked={form.free_gate}
                            onChange={(e) => setForm((p) => ({ ...p, free_gate: e.target.checked }))}
                        />
                    </div>

                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowAddModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Pengajuan Izin</Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(selectedItem)}
                onClose={() => setSelectedItem(null)}
                title="Detail & Persetujuan Izin"
                subtitle={selectedItem ? `${selectedItem.permission_code} • ${selectedItem.title}` : ''}
                maxWidth="max-w-lg"
            >
                {isDetailLoading ? (
                    <div className="space-y-3 animate-pulse py-3">
                        <div className="h-16 w-full bg-slate-100 rounded-sm" />
                        <div className="h-24 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
                    <div className="space-y-3.5 text-xs">
                        <div className="p-3 rounded-sm bg-slate-50 border border-slate-200 space-y-1">
                            <p className="font-semibold text-slate-800">{selectedItem?.type_name}</p>
                            <p className="text-slate-600">{selectedDetail?.reason || '-'}</p>
                            <p className="text-[11px] font-mono text-slate-400">
                                {selectedItem?.start_at} &ndash; {selectedItem?.end_at}
                            </p>
                        </div>

                        {(selectedDetail?.has_attachment || selectedItem?.has_attachment) && (selectedDetail?.attachment_url || selectedItem?.attachment_url) ? (
                            <div className="border border-slate-200 rounded-sm p-2.5 space-y-2 bg-white">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <Paperclip className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                        <span className="font-semibold text-slate-700 truncate">
                                            Lampiran: {selectedDetail?.attachment_name || selectedItem?.attachment_name || 'Dokumen Izin'}
                                        </span>
                                    </div>
                                    <a
                                        href={selectedDetail?.attachment_url || selectedItem?.attachment_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-[11px] hover:bg-emerald-100 shrink-0"
                                    >
                                        <span>Buka Lampiran</span>
                                        <ExternalLink className="w-3 h-3" />
                                    </a>
                                </div>
                                {(selectedDetail?.attachment_is_image ?? selectedItem?.attachment_is_image) ? (
                                    <a
                                        href={selectedDetail?.attachment_url || selectedItem?.attachment_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block rounded-sm overflow-hidden border border-slate-200 bg-slate-50"
                                    >
                                        <img
                                            src={selectedDetail?.attachment_url || selectedItem?.attachment_url}
                                            alt={selectedDetail?.attachment_name || selectedItem?.attachment_name || 'Lampiran Surat Izin'}
                                            className="w-full max-h-56 object-contain mx-auto"
                                        />
                                    </a>
                                ) : null}
                            </div>
                        ) : null}

                        {Array.isArray(selectedDetail?.persons) && selectedDetail.persons.length > 0 ? (
                            <div className="border border-slate-200 rounded-sm p-2.5 space-y-1.5">
                                <p className="font-semibold text-slate-700">Peserta Terdaftar ({selectedDetail.persons.length} Siswa)</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedDetail.persons.map((p) => (
                                        <Badge key={p.id} tone="blue">{p.full_name} ({p.class_name})</Badge>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {Array.isArray(selectedDetail?.statuses) && selectedDetail.statuses.length > 0 ? (
                            <div className="border border-slate-200 rounded-sm overflow-hidden">
                                <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                                    Riwayat Status Persetujuan
                                </div>
                                <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                                    {selectedDetail.statuses.map((st) => {
                                        const info = STATUS_DISPLAY[st.status] || { label: st.status, tone: 'slate' };
                                        return (
                                            <div key={st.id} className="px-3 py-2 flex items-start justify-between gap-2">
                                                <div>
                                                    <Badge tone={info.tone}>{info.label}</Badge>
                                                    <p className="text-slate-600 mt-0.5">{st.notes}</p>
                                                </div>
                                                <span className="text-[10px] text-slate-400 whitespace-nowrap">{st.changed_by_name}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        <Input
                            label="Catatan Verifikator (Opsional)"
                            value={decisionNotes}
                            onChange={(e) => setDecisionNotes(e.target.value)}
                            placeholder="Catatan keputusan persetujuan atau penolakan..."
                        />

                        <Checkbox
                            label="Sinkronkan ke Bebas Tap Gerbang & Absensi Mapel selama masa izin"
                            checked={syncDecisionGate}
                            onChange={(e) => setSyncDecisionGate(e.target.checked)}
                        />

                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="danger" size="sm" loading={isLocked} onClick={() => handleDecision('REJECTED')}>
                                Tolak
                            </Button>
                            <Button variant="primary" size="sm" loading={isLocked} onClick={() => handleDecision('APPROVED')}>
                                Setujui Izin
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AppLayout>
    );
}
