import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CreditCard, IdCard, Plus, Radio, ShieldAlert, ShieldCheck, Unlink } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select } from '../../../components/ui';
import {
    patchRfidAfterMutation,
    setRfidDetailCache,
    setRfidPageCache,
} from '../../../store/slices/civitasSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function generateRandomUid() {
    const hex = () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase();
    return `${hex()}:${hex()}:${hex()}:${hex()}`;
}

const STATUS_DISPLAY = {
    ACTIVE: { label: 'Aktif', tone: 'emerald' },
    UNLINKED: { label: 'Belum Ditautkan', tone: 'amber' },
    BLOCKED: { label: 'Terblokir', tone: 'rose' },
    LOST: { label: 'Hilang', tone: 'rose' },
};

export default function CivitasSiswaRfid() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.civitas.rfidCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const studentOptions = cache.studentOptions || [];
    const deviceOptions = cache.deviceOptions || [];
    const { isLocked, runLocked } = useActionLock();

    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isTableLoading, setIsTableLoading] = useState(true);

    const [selectedCard, setSelectedCard] = useState(null);
    const [manageForm, setManageForm] = useState(null);
    const [isManageLoading, setIsManageLoading] = useState(false);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCardForm, setNewCardForm] = useState({
        credential_value: '',
        person_id: '',
        device_ids: [],
    });

    const listSeqRef = useRef(0);
    const detailSeqRef = useRef(0);

    const quickUidRef = useRef(null);
    const [quickScanForm, setQuickScanForm] = useState({
        person_id: '',
        credential_value: '',
    });

    const handleQuickScanSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const cleanUid = sanitizeCode(quickScanForm.credential_value, 40);
            if (!cleanUid) {
                toast.error('Tap atau ketik UID kartu RFID terlebih dahulu.');
                quickUidRef.current?.focus();
                return;
            }

            try {
                const res = await fetch('/civitas/siswa/rfid', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        credential_value: cleanUid,
                        person_id: quickScanForm.person_id ? Number(quickScanForm.person_id) : null,
                        device_ids: deviceOptions[0]?.id ? [deviceOptions[0].id] : [],
                        status: quickScanForm.person_id ? 'ACTIVE' : 'UNLINKED',
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menautkan kartu.');
                }

                dispatch(patchRfidAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message || 'Kartu RFID berhasil ditautkan.');
                setQuickScanForm((prev) => ({ ...prev, credential_value: '' }));
                setTimeout(() => quickUidRef.current?.focus(), 50);
            } catch (err) {
                toast.error(err.message || 'Gagal menautkan kartu RFID.');
            }
        });
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        if (deviceOptions.length > 0 && newCardForm.device_ids.length === 0) {
            setNewCardForm((prev) => ({
                ...prev,
                device_ids: [deviceOptions[0].id],
            }));
        }
    }, [deviceOptions, newCardForm.device_ids.length]);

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

        fetch(`/civitas/siswa/rfid/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat daftar kartu RFID.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setRfidPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        studentOptions: json.student_options,
                        deviceOptions: json.device_options,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat daftar kartu RFID.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [statusFilter, page, perPage, debouncedSearch, cacheKey, currentPageEntry, dispatch]);

    const openManageModal = async (card) => {
        const key = String(card.id);
        setSelectedCard(card);

        const baseForm = {
            id: card.id,
            credential_value: card.credential_value,
            person_id: card.person_id ? String(card.person_id) : '',
            status: card.status,
            block_reason: '',
            device_ids: card.device_id ? [card.device_id] : [],
        };

        if (Object.hasOwn(detailsCache, key)) {
            setManageForm({
                ...baseForm,
                block_reason: detailsCache[key].block_reason || '',
                device_ids: detailsCache[key].device_ids || baseForm.device_ids,
            });
            setIsManageLoading(false);
            return;
        }

        setManageForm(baseForm);
        const seq = ++detailSeqRef.current;
        setIsManageLoading(true);

        try {
            const res = await fetch(`/civitas/siswa/rfid/${card.id}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat detail kartu RFID.');
            const json = await res.json();
            if (seq !== detailSeqRef.current) return;
            const detail = json.data || {};
            dispatch(setRfidDetailCache({ id: card.id, detail }));
            setManageForm({
                ...baseForm,
                block_reason: detail.block_reason || '',
                device_ids: detail.device_ids || baseForm.device_ids,
            });
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail kartu.');
        } finally {
            if (seq === detailSeqRef.current) {
                setIsManageLoading(false);
            }
        }
    };

    const toggleDevice = (setter, deviceId) => {
        setter((prev) => {
            const exists = prev.device_ids.includes(deviceId);
            return {
                ...prev,
                device_ids: exists
                    ? prev.device_ids.filter((id) => id !== deviceId)
                    : [...prev.device_ids, deviceId],
            };
        });
    };

    const handleSaveManage = (e) => {
        e.preventDefault();
        if (!selectedCard || !manageForm) return;

        runLocked(async () => {
            const payload = {
                credential_value: sanitizeCode(manageForm.credential_value, 40) || selectedCard.credential_value,
                person_id: manageForm.person_id ? Number(manageForm.person_id) : null,
                status: manageForm.person_id ? manageForm.status : (manageForm.status === 'BLOCKED' ? 'BLOCKED' : 'UNLINKED'),
                device_ids: manageForm.device_ids,
                block_reason: sanitizeText(manageForm.block_reason, 250) || null,
            };

            try {
                const res = await fetch(`/civitas/siswa/rfid/${selectedCard.id}`, {
                    method: 'PUT',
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
                    throw new Error(firstErr || json.message || 'Gagal menyimpan konfigurasi kartu.');
                }

                dispatch(patchRfidAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setSelectedCard(null);
            } catch (err) {
                toast.error(err.message || 'Gagal menyimpan kartu RFID.');
            }
        });
    };

    const handleUnlinkCard = () => {
        if (!selectedCard) return;
        runLocked(async () => {
            try {
                const res = await fetch(`/civitas/siswa/rfid/${selectedCard.id}/unlink`, {
                    method: 'PATCH',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal melepas tautan kartu.');

                dispatch(patchRfidAfterMutation({ summary: json.summary }));
                toast.info(json.message);
                setSelectedCard(null);
            } catch (err) {
                toast.error(err.message || 'Gagal melepas kartu.');
            }
        });
    };

    const handleToggleBlockCard = () => {
        if (!selectedCard || !manageForm) return;
        runLocked(async () => {
            try {
                const res = await fetch(`/civitas/siswa/rfid/${selectedCard.id}/toggle-block`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        block_reason: sanitizeText(manageForm.block_reason, 250) || null,
                    }),
                });
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Gagal memperbarui status blokir kartu.');

                dispatch(patchRfidAfterMutation({ summary: json.summary, detail: json.detail }));
                if (json.data?.status === 'BLOCKED') {
                    toast.warning(json.message);
                } else {
                    toast.success(json.message);
                }
                setSelectedCard(null);
            } catch (err) {
                toast.error(err.message || 'Gagal memperbarui blokir kartu.');
            }
        });
    };

    const handleCreateCard = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const cleanUid = sanitizeCode(newCardForm.credential_value, 40);
            if (!cleanUid) {
                toast.error('UID kartu RFID wajib diisi atau dipindai melalui reader.');
                return;
            }

            try {
                const res = await fetch('/civitas/siswa/rfid', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        credential_value: cleanUid,
                        person_id: newCardForm.person_id ? Number(newCardForm.person_id) : null,
                        device_ids: newCardForm.device_ids,
                        status: newCardForm.person_id ? 'ACTIVE' : 'UNLINKED',
                    }),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal mendaftarkan kartu.');
                }

                dispatch(patchRfidAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setShowCreateModal(false);
                setNewCardForm({
                    credential_value: '',
                    person_id: '',
                    device_ids: deviceOptions[0]?.id ? [deviceOptions[0].id] : [],
                });
            } catch (err) {
                toast.error(err.message || 'Gagal mendaftarkan kartu RFID.');
            }
        });
    };

    const ownerSelectOptions = useMemo(
        () => [
            { value: '', label: 'Kartu Cadangan Standby', description: 'Belum ditautkan ke siswa' },
            ...studentOptions.map((s) => ({
                value: String(s.id),
                label: s.full_name,
                description: `NISN ${s.identity_number} • ${s.unit_placement}`,
            })),
        ],
        [studentOptions],
    );

    const columns = useMemo(
        () => [
            {
                header: 'UID Kartu',
                accessorKey: 'credential_value',
                cell: ({ row }) => (
                    <div>
                        <span className="font-mono font-bold text-slate-900">{row.original.credential_value}</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{row.original.credential_type}</p>
                    </div>
                ),
            },
            {
                header: 'Pemilik Kartu',
                accessorKey: 'owner_name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.owner_name}</p>
                        <p className="text-[11px] text-slate-500">
                            {row.original.owner_identity_number ? `NISN ${row.original.owner_identity_number}` : 'Stok Cadangan'}
                        </p>
                    </div>
                ),
            },
            {
                header: 'Unit SMK',
                accessorKey: 'owner_unit_placement',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Putra' ? 'blue' : getValue() === 'Putri' ? 'purple' : 'slate'}>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                header: 'Terminal & Cakupan Gerbang',
                accessorKey: 'device_name',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-slate-700">{row.original.device_name}</p>
                        <p className="text-[10px] text-slate-400">{row.original.allowed_devices_count} Terminal Aktif</p>
                    </div>
                ),
            },
            {
                header: 'Status Kartu',
                accessorKey: 'status',
                cell: ({ getValue }) => {
                    const info = STATUS_DISPLAY[getValue()] || { label: getValue(), tone: 'slate' };
                    return (
                        <Badge tone={info.tone} dot>
                            {info.label}
                        </Badge>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Pengaturan',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => openManageModal(row.original)}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    >
                        Kelola &rarr;
                    </button>
                ),
            },
        ],
        [detailsCache],
    );

    const showKpiSkeleton = isTableLoading && !summary;

    return (
        <AppLayout
            title="Kartu RFID Siswa"
            breadcrumb={[
                { label: 'Manajemen Siswa', href: '/civitas/siswa' },
                { label: 'Kartu RFID Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={IdCard}
                title="Registrasi & Blokir Kartu Pintar RFID"
                description="Kelola penautan UID kartu pelajar dengan profil siswa, hak akses reader gerbang, serta blokir kartu hilang."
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
                    <StatCard title="TOTAL KARTU TERDAFTAR" value={summary?.total_cards ?? 0} unit="Kartu" subtitle="Unit SMK Putra & Putri" color="blue" icon={IdCard} />
                    <StatCard title="KARTU AKTIF" value={summary?.active_cards ?? 0} unit="Kartu" subtitle="Terhubung ke reader gate" color="emerald" icon={Radio} />
                    <StatCard title="CADANGAN STANDBY" value={summary?.unlinked_cards ?? 0} unit="Kartu" subtitle="Siap tautkan ke siswa baru" color="purple" icon={CreditCard} />
                    <StatCard title="DIBLOKIR / HILANG" value={summary?.blocked_cards ?? 0} unit="Kartu" subtitle="Ditolak otomatis di gate" color="orange" icon={ShieldAlert} />
                </div>
            )}

            <form onSubmit={handleQuickScanSubmit} className="bg-white rounded-sm border border-slate-200/90 p-4 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Tautan Cepat USB Reader (Quick Scan RFID)
                        </h3>
                        <p className="text-[11px] text-slate-500">
                            Pilih siswa lalu tempelkan kartu pada reader (otomatis simpan saat Enter) tanpa perlu membuka modal.
                        </p>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-5">
                        <Combobox
                            label="Siswa Pemilik Kartu"
                            options={ownerSelectOptions}
                            value={quickScanForm.person_id}
                            onChange={(val) => {
                                setQuickScanForm((p) => ({ ...p, person_id: val }));
                                setTimeout(() => quickUidRef.current?.focus(), 50);
                            }}
                            placeholder="Cari nama / NISN siswa..."
                        />
                    </div>
                    <div className="md:col-span-5">
                        <Input
                            ref={quickUidRef}
                            label="Tap / Scan UID Kartu RFID"
                            placeholder="Arahkan kursor & tap kartu di reader..."
                            value={quickScanForm.credential_value}
                            onChange={(e) => setQuickScanForm((p) => ({ ...p, credential_value: e.target.value }))}
                        />
                    </div>
                    <div className="md:col-span-2">
                        <Button type="submit" variant="primary" size="md" className="w-full" leftIcon={Radio} loading={isLocked}>
                            Tautkan
                        </Button>
                    </div>
                </div>
            </form>

            <DataTable
                title="Inventaris Kartu RFID Siswa"
                subtitle="Klik Kelola pada baris kartu untuk menautkan siswa, membatasi akses reader, atau memblokir kartu hilang."
                countLabel="Kartu"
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
                searchPlaceholder="Cari UID kartu, nama siswa, atau NISN..."
                preferenceKey="civitas_siswa_rfid"
                persistColumns
                data={rows}
                columns={columns}
                exportFilename="inventaris-kartu-rfid.csv"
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
                            { value: 'ACTIVE', label: 'Aktif' },
                            { value: 'UNLINKED', label: 'Belum Ditautkan' },
                            { value: 'BLOCKED', label: 'Terblokir' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowCreateModal(true)}>
                        Daftarkan Kartu Baru
                    </Button>
                )}
                onResetFilters={() => {
                    setStatusFilter('all');
                    setSearchInput('');
                    setPage(1);
                }}
            />

            <Modal
                open={Boolean(selectedCard)}
                onClose={() => setSelectedCard(null)}
                title={`Pengaturan Kartu RFID ${selectedCard?.credential_value || ''}`}
                maxWidth="max-w-lg"
            >
                {isManageLoading || !manageForm ? (
                    <div className="space-y-3 animate-pulse py-4">
                        <div className="h-9 w-full bg-slate-100 rounded-sm" />
                        <div className="h-20 w-full bg-slate-100 rounded-sm" />
                    </div>
                ) : (
                    <form onSubmit={handleSaveManage} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                                label="UID Kartu"
                                value={manageForm.credential_value}
                                onChange={(e) => setManageForm((p) => ({ ...p, credential_value: e.target.value }))}
                            />
                            <Select
                                label="Status Operasional"
                                value={manageForm.status}
                                onChange={(e) => setManageForm((p) => ({ ...p, status: e.target.value }))}
                                options={[
                                    { value: 'ACTIVE', label: 'Aktif' },
                                    { value: 'UNLINKED', label: 'Belum Ditautkan' },
                                    { value: 'BLOCKED', label: 'Terblokir' },
                                ]}
                            />
                        </div>

                        <Combobox
                            label="Pemilik Kartu (Siswa)"
                            value={manageForm.person_id}
                            onChange={(val) => setManageForm((p) => ({
                                ...p,
                                person_id: val,
                                status: val ? 'ACTIVE' : 'UNLINKED',
                            }))}
                            options={ownerSelectOptions}
                        />

                        <div>
                            <p className="text-[11px] font-semibold text-slate-600 mb-1.5">Akses Pembaca Gerbang</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {deviceOptions.map((dev) => {
                                    const active = manageForm.device_ids.includes(dev.id);
                                    return (
                                        <button
                                            key={dev.id}
                                            type="button"
                                            onClick={() => toggleDevice(setManageForm, dev.id)}
                                            className={`px-3 py-1.5 rounded-sm border text-left text-xs transition-colors cursor-pointer ${
                                                active
                                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                            }`}
                                        >
                                            {dev.device_name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <Input
                            label="Keterangan / Alasan Blokir (Opsional)"
                            value={manageForm.block_reason}
                            onChange={(e) => setManageForm((p) => ({ ...p, block_reason: e.target.value }))}
                            placeholder="Diisi jika kartu dilaporkan hilang atau dibekukan"
                        />

                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Button type="button" variant="secondary" size="sm" leftIcon={Unlink} loading={isLocked} onClick={handleUnlinkCard}>
                                    Lepas Tautan
                                </Button>
                                <Button
                                    type="button"
                                    variant={manageForm.status === 'BLOCKED' ? 'secondary' : 'danger'}
                                    size="sm"
                                    leftIcon={manageForm.status === 'BLOCKED' ? ShieldCheck : ShieldAlert}
                                    loading={isLocked}
                                    onClick={handleToggleBlockCard}
                                >
                                    {manageForm.status === 'BLOCKED' ? 'Buka Blokir' : 'Blokir Kartu'}
                                </Button>
                            </div>
                            <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                Simpan Perubahan
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Daftarkan Kartu RFID Baru" maxWidth="max-w-lg">
                <form onSubmit={handleCreateCard} className="space-y-3.5">
                    <div className="flex items-end gap-2">
                        <div className="flex-1">
                            <Input
                                label="UID Kartu (Tap Reader / Ketik)"
                                required
                                value={newCardForm.credential_value}
                                onChange={(e) => setNewCardForm((p) => ({ ...p, credential_value: e.target.value }))}
                                placeholder="E2:80:68:9A"
                            />
                        </div>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setNewCardForm((p) => ({ ...p, credential_value: generateRandomUid() }))}
                        >
                            Simulasikan Tap UID
                        </Button>
                    </div>

                    <Combobox
                        label="Tautkan ke Siswa (Opsional)"
                        value={newCardForm.person_id}
                        onChange={(val) => setNewCardForm((p) => ({ ...p, person_id: val }))}
                        options={ownerSelectOptions}
                    />

                    <div>
                        <p className="text-[11px] font-semibold text-slate-600 mb-1.5">Akses Pembaca Gerbang</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {deviceOptions.map((dev) => {
                                const active = newCardForm.device_ids.includes(dev.id);
                                return (
                                    <button
                                        key={dev.id}
                                        type="button"
                                        onClick={() => toggleDevice(setNewCardForm, dev.id)}
                                        className={`px-3 py-1.5 rounded-sm border text-left text-xs transition-colors cursor-pointer ${
                                            active
                                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        {dev.device_name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowCreateModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Daftarkan Kartu</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
