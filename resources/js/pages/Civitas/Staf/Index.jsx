import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Edit3, Eye, IdCard, Plus, Trash2, Users } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import DeleteConfirmModal from '../../../components/common/DeleteConfirmModal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/Textarea';
import Badge from '../../../components/ui/Badge';
import {
    addStaff,
    patchStaffAfterMutation,
    setStaffDetailCache,
    setStaffPageCache,
} from '../../../store/slices/civitasSlice';
import { clampNumber, resolveCachedAvatarPhoto, sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

const INITIAL_STAFF_FORM = {
    full_name: '',
    position_title: '',
    work_unit: 'Tata Usaha & Administrasi',
    sso_role: 'Staf Administrasi',
    campus_location: 'Kantor Pusat SMK',
    phone: '',
    rfid_uid: '',
    duty_status: 'Aktif',
    notes: '',
};

export default function CivitasStafIndex() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.civitas.staffCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const { isLocked, runLocked } = useActionLock();

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [detailItem, setDetailItem] = useState(null);
    const [detailExtra, setDetailExtra] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);
    const [isEditLoading, setIsEditLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(INITIAL_STAFF_FORM);

    const listSeqRef = useRef(0);
    const detailSeqRef = useRef(0);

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

        fetch(`/civitas/staf/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat daftar staf.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setStaffPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat direktori staf.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const fetchStaffLazyDetail = async (staffId) => {
        const key = String(staffId);
        if (Object.hasOwn(detailsCache, key)) {
            return detailsCache[key];
        }

        const seq = ++detailSeqRef.current;
        const res = await fetch(`/civitas/staf/${staffId}`, { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('Gagal memuat detail staf.');
        const json = await res.json();
        if (seq !== detailSeqRef.current) return null;
        const detail = json.data || {};
        dispatch(setStaffDetailCache({ id: staffId, detail }));
        return detail;
    };

    const openDetailModal = async (staff) => {
        const key = String(staff.id);
        setDetailItem(staff);

        if (Object.hasOwn(detailsCache, key)) {
            setDetailExtra(detailsCache[key]);
            setIsDetailLoading(false);
            return;
        }

        setDetailExtra(null);
        setIsDetailLoading(true);
        try {
            const detail = await fetchStaffLazyDetail(staff.id);
            if (detail) setDetailExtra(detail);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail kontak staf.');
        } finally {
            setIsDetailLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditingId(null);
        setForm({
            ...INITIAL_STAFF_FORM,
            rfid_uid: `ST-${String((meta.total || 0) + 1).padStart(3, '0')}-X${Math.floor(1 + Math.random() * 8)}`,
        });
        setIsEditLoading(false);
        setShowModal(true);
    };

    const openEditModal = async (staff) => {
        const key = String(staff.id);
        setEditingId(staff.id);
        setShowModal(true);

        const baseForm = {
            full_name: staff.full_name || '',
            position_title: staff.position_title || '',
            work_unit: staff.work_unit || 'Administrasi Pusat',
            sso_role: staff.sso_role || '',
            campus_location: staff.campus_location || 'Kantor Pusat SMK',
            phone: '',
            rfid_uid: staff.rfid_uid === '-' ? '' : staff.rfid_uid || '',
            duty_status: staff.duty_status || 'Aktif',
            notes: '',
        };

        if (Object.hasOwn(detailsCache, key)) {
            setForm({
                ...baseForm,
                phone: detailsCache[key].phone === '-' ? '' : detailsCache[key].phone || '',
                notes: detailsCache[key].notes || '',
            });
            setIsEditLoading(false);
            return;
        }

        setForm(baseForm);
        setIsEditLoading(true);
        try {
            const detail = await fetchStaffLazyDetail(staff.id);
            if (detail) {
                setForm({
                    ...baseForm,
                    phone: detail.phone === '-' ? '' : detail.phone || '',
                    notes: detail.notes || '',
                });
            }
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail staf.');
        } finally {
            setIsEditLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const safeName = sanitizeText(form.full_name, 160);
            const safePosition = sanitizeText(form.position_title, 140);
            if (!safeName || !safePosition) {
                toast.error('Nama lengkap dan jabatan staf wajib diisi.');
                return;
            }

            const payload = {
                full_name: safeName,
                position_title: safePosition,
                work_unit: sanitizeText(form.work_unit, 120),
                sso_role: sanitizeText(form.sso_role, 120) || 'Staf Operasional',
                campus_location: sanitizeText(form.campus_location, 120),
                phone: sanitizeText(form.phone, 30) || null,
                rfid_uid: sanitizeCode(form.rfid_uid, 40) || null,
                duty_status: form.duty_status,
                notes: sanitizeText(form.notes, 400) || null,
            };

            try {
                const url = editingId ? `/civitas/staf/${editingId}` : '/civitas/staf';
                const method = editingId ? 'PUT' : 'POST';

                const res = await fetch(url, {
                    method,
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
                    throw new Error(firstErr || json.message || 'Gagal menyimpan data staf.');
                }

                if (!editingId && typeof addStaff === 'function' && json.data) {
                    dispatch(
                        addStaff({
                            id: json.data.id,
                            name: json.data.full_name,
                            position: json.data.position_title,
                            unit: json.data.work_unit,
                            role: json.data.sso_role,
                            campus: json.data.campus_location,
                            rfid: json.data.rfid_uid,
                            status: json.data.duty_status,
                        }),
                    );
                }

                dispatch(patchStaffAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setShowModal(false);
            } catch (err) {
                toast.error(err.message || 'Gagal menyimpan data staf.');
            }
        });
    };

    const handleDelete = (staff) => {
        setDeleteTarget(staff);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        const staff = deleteTarget;
        runLocked(async () => {
            try {
                const res = await fetch(`/civitas/staf/${staff.id}`, {
                    method: 'DELETE',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal menghapus data staf.');

                dispatch(patchStaffAfterMutation({ summary: json.summary, deletedId: staff.id }));
                toast.warning(json.message);
                setDeleteTarget(null);
            } catch (err) {
                toast.error(err.message || 'Gagal menghapus data staf.');
            }
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama & Jabatan',
                accessorKey: 'full_name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <img
                            src={resolveCachedAvatarPhoto(row.original, detailsCache)}
                            alt={row.original.full_name}
                            onError={(e) => {
                                if (!e.currentTarget.src.endsWith('/images/default-avatar.svg')) {
                                    e.currentTarget.src = '/images/default-avatar.svg';
                                }
                            }}
                            className="w-8 h-8 rounded-full object-cover bg-slate-100 border border-emerald-200/70 shrink-0"
                        />
                        <div>
                            <Link
                                href={`/civitas/staf/${row.original.id}`}
                                className="font-semibold text-slate-900 hover:text-emerald-700 transition-colors"
                            >
                                {row.original.full_name}
                            </Link>
                            <div className="text-[11px] text-slate-400">{row.original.position_title || '-'}</div>
                        </div>
                    </div>
                ),
            },
            { header: 'Unit Kerja', accessorKey: 'work_unit' },
            { header: 'Role SSO', accessorKey: 'sso_role' },
            { header: 'Penempatan Unit', accessorKey: 'campus_location' },
            {
                header: 'RFID',
                accessorKey: 'rfid_uid',
                cell: ({ getValue }) => <span className="font-mono text-slate-700">{getValue() || '-'}</span>,
            },
            {
                header: 'Status',
                accessorKey: 'duty_status',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Nonaktif' ? 'rose' : 'emerald'} dot>
                        {getValue() || 'Aktif'}
                    </Badge>
                ),
            },
            {
                header: 'Aksi',
                id: 'actions',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center justify-end gap-1">
                        <Link
                            href={`/civitas/staf/${row.original.id}`}
                            title="Lihat Detail Staf"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer inline-flex"
                        >
                            <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                            type="button"
                            onClick={() => openEditModal(row.original)}
                            title="Edit Staf"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(row.original)}
                            title="Hapus Staf"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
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
        <AppLayout title="Pengurus & Staf" breadcrumb={[{ label: 'Pengurus & Staf' }]}>
            <PageHeader
                variant="list"
                title="Direktori Staf & Pengurus"
                description="Tenaga kependidikan non-mengajar: Tata Usaha, IT Data Center, operator presensi/Dapodik, perpustakaan, sarpras lab, serta keamanan gerbang."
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
                    <StatCard
                        title="TOTAL STAF AKTIF"
                        value={summary?.total_staf ?? 0}
                        unit="Staf"
                        subtitle="TU, IT, Operator, Perpus, Lab & Keamanan"
                        color="blue"
                        icon={Users}
                    />
                    <StatCard
                        title="KARTU AKSES STAF"
                        value={summary?.active_cards ?? 0}
                        unit="Kartu"
                        subtitle="Terdaftar pada sistem gerbang RFID"
                        color="emerald"
                        icon={IdCard}
                    />
                </div>
            )}

            <DataTable
                title="Daftar Staf & Tenaga Kependidikan"
                subtitle="Kelola data kepegawaian, hak akses SSO operasional, dan kartu presensi gerbang staf."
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
                searchPlaceholder="Cari nama, jabatan, unit kerja, role..."
                preferenceKey="civitas_staf_daftar"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="direktori-staf.csv"
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Tambah Staf
                    </Button>
                )}
            />

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title={editingId ? 'Edit Data Staf & Pengurus' : 'Tambah Staf / Pengurus Baru'}
                maxWidth="max-w-lg"
            >
                {isEditLoading ? (
                    <div className="space-y-3 animate-pulse py-3">
                        <div className="h-9 w-full bg-slate-100 rounded-sm" />
                        <div className="h-24 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-3.5">
                        <Input
                            label="Nama Lengkap & Gelar"
                            required
                            value={form.full_name}
                            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                            placeholder="Contoh: Agus Priyono, S.Kom."
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Jabatan"
                                required
                                value={form.position_title}
                                onChange={(e) => setForm((p) => ({ ...p, position_title: e.target.value }))}
                                placeholder="Operator Dapodik & Presensi"
                            />
                            <Input
                                label="Unit Kerja"
                                required
                                value={form.work_unit}
                                onChange={(e) => setForm((p) => ({ ...p, work_unit: e.target.value }))}
                                placeholder="Tata Usaha / Pusat Data"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="Role SSO Aplikasi"
                                value={form.sso_role}
                                onChange={(e) => setForm((p) => ({ ...p, sso_role: e.target.value }))}
                                placeholder="Operator Data & RFID"
                            />
                            <Select
                                label="Penempatan Unit"
                                value={form.campus_location}
                                onChange={(e) => setForm((p) => ({ ...p, campus_location: e.target.value }))}
                                options={[
                                    { value: 'Kantor Pusat SMK', label: 'Kantor Pusat SMK' },
                                    { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                    { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                    { value: 'Unit SMK Putra & Putri', label: 'Unit SMK Putra & Putri' },
                                    { value: 'Server Room Pusat', label: 'Server Room Pusat' },
                                    { value: 'Pos Gerbang Utama Putra', label: 'Pos Gerbang Utama Putra' },
                                ]}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Input
                                label="No. WhatsApp / HP"
                                value={form.phone}
                                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                                placeholder="0812-xxxx-xxxx"
                            />
                            <Input
                                label="Kode Kartu RFID"
                                value={form.rfid_uid}
                                onChange={(e) => setForm((p) => ({ ...p, rfid_uid: e.target.value.toUpperCase() }))}
                                placeholder="ST-007-G7"
                            />
                            <Select
                                label="Status"
                                value={form.duty_status}
                                onChange={(e) => setForm((p) => ({ ...p, duty_status: e.target.value }))}
                                options={[
                                    { value: 'Aktif', label: 'Aktif' },
                                    { value: 'Bertugas', label: 'Bertugas' },
                                    { value: 'Nonaktif', label: 'Nonaktif' },
                                ]}
                            />
                        </div>
                        <Textarea
                            label="Catatan Kepegawaian (Opsional)"
                            rows={2}
                            value={form.notes}
                            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                        />
                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                {editingId ? 'Simpan Perubahan' : 'Tambah Staf'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                open={Boolean(detailItem)}
                onClose={() => setDetailItem(null)}
                title={detailItem?.full_name || 'Detail Staf'}
                subtitle={detailItem?.position_title}
            >
                {isDetailLoading ? (
                    <div className="space-y-2.5 animate-pulse py-3">
                        <div className="h-5 w-full bg-slate-100 rounded-sm" />
                        <div className="h-5 w-full bg-slate-100 rounded-sm" />
                        <div className="h-12 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : detailItem ? (
                    <div className="space-y-2.5 text-xs">
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Unit Kerja</span><span className="font-semibold text-slate-900">{detailItem.work_unit}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Role SSO</span><span className="font-semibold text-emerald-700">{detailItem.sso_role}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Penempatan</span><span className="font-medium text-slate-800">{detailItem.campus_location}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">No. HP / WA</span><span className="font-mono text-slate-800">{detailExtra?.phone || '-'}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Kode Kartu RFID</span><span className="font-mono font-bold text-slate-900">{detailItem.rfid_uid}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Status</span><Badge tone={detailItem.duty_status === 'Nonaktif' ? 'rose' : 'emerald'} dot>{detailItem.duty_status}</Badge></div>
                        {detailExtra?.notes ? (
                            <div className="py-1.5 text-slate-600 bg-slate-50 rounded px-2.5 border border-slate-100">{detailExtra.notes}</div>
                        ) : null}
                        <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                            <Button variant="secondary" size="sm" onClick={() => setDetailItem(null)}>Tutup</Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    const picked = detailItem;
                                    setDetailItem(null);
                                    openEditModal(picked);
                                }}
                            >
                                Edit Data Staf
                            </Button>
                        </div>
                    </div>
                ) : null}
            </Modal>

            <DeleteConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="Hapus Data Staf"
                itemLabel={deleteTarget?.full_name || 'data staf'}
                loading={isLocked}
            />
        </AppLayout>
    );
}
