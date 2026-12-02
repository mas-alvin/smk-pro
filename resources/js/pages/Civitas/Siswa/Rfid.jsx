import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CreditCard, IdCard, Plus, Radio, ShieldAlert, ShieldCheck, Unlink } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select } from '../../../components/ui';
import { addRfidCard, unlinkRfidCard, updateRfidCard } from '../../../store/slices/civitasSlice';
import { sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

const OWNER_PRESETS = [
    { value: 'Randi Pangalila Putra', label: 'Randi Pangalila Putra', description: 'Siswa (XII RPL 1) • Putra' },
    { value: 'Salsa Bila Ramadhani', label: 'Salsa Bila Ramadhani', description: 'Siswa (XI TKJ 2) • Putri' },
    { value: 'Muhammad Zaky Al-Faruq', label: 'Muhammad Zaky Al-Faruq', description: 'Siswa (XII RPL 1) • Putra' },
    { value: 'Aisyah Putri Azzahra', label: 'Aisyah Putri Azzahra', description: 'Siswa (X TB 1) • Putri' },
    { value: 'Aditya Bagus Saputra', label: 'Aditya Bagus Saputra', description: 'Siswa (X RPL 1) • Putra' },
    { value: 'Bahrul Ulum Al-Munawwar', label: 'Bahrul Ulum Al-Munawwar', description: 'Siswa (XI DKV 1) • Putra' },
    { value: 'Kartu Cadangan Standby', label: 'Kartu Cadangan Standby', description: 'Belum ditautkan ke siswa' },
];

const GATE_ACCESS_OPTIONS = [
    'Gate Utama Putra',
    'Gate Utama Putri',
    'Pos Satpam Barat',
    'Perpustakaan & Lab Kejuruan',
];

function generateRandomUid() {
    const hex = () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase();
    return `${hex()}:${hex()}:${hex()}:${hex()}`;
}

export default function CivitasSiswaRfid() {
    const dispatch = useDispatch();
    const { stats, rfidCards: cardList } = useSelector((state) => state.civitas);
    const { runLocked } = useActionLock();
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedCard, setSelectedCard] = useState(null);
    const [manageForm, setManageForm] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCardForm, setNewCardForm] = useState({
        uid: '',
        owner: 'Aditya Bagus Saputra',
        role: 'Siswa (X RPL 1)',
        campus: 'Putra',
        type: 'Mifare Classic 1K',
        terminal: 'Gate Utama Putra (Inbound-01)',
        gates: ['Gate Utama Putra', 'Perpustakaan & Lab Kejuruan'],
    });

    const filteredCards = useMemo(
        () => cardList.filter((card) => statusFilter === 'all' || card.status === statusFilter),
        [cardList, statusFilter],
    );

    const dynamicCounts = useMemo(() => {
        const aktif = cardList.filter((c) => c.status === 'Aktif').length;
        const standby = cardList.filter((c) => c.status === 'Belum Ditautkan').length;
        const terblokir = cardList.filter((c) => c.status === 'Terblokir').length;
        return { aktif, standby, terblokir };
    }, [cardList]);

    const openManageModal = (card) => {
        setSelectedCard(card);
        setManageForm({
            ...card,
            gates: card.gates || ['Gate Utama Putra', 'Gate Utama Putri'],
            block_reason: card.block_reason || '',
        });
    };

    const toggleGateAccess = (setter, gateName) => {
        setter((prev) => {
            const exists = prev.gates.includes(gateName);
            return {
                ...prev,
                gates: exists ? prev.gates.filter((g) => g !== gateName) : [...prev.gates, gateName],
            };
        });
    };

    const handleOwnerChange = (setter, ownerName) => {
        const match = OWNER_PRESETS.find((o) => o.value === ownerName);
        if (!match) {
            setter((p) => ({ ...p, owner: ownerName }));
            return;
        }
        const [rolePart, campusPart] = (match.description || '').split(' • ');
        setter((p) => ({
            ...p,
            owner: ownerName,
            role: ownerName === 'Kartu Cadangan Standby' ? 'Cadangan Standby' : rolePart || p.role,
            campus: campusPart || (ownerName === 'Kartu Cadangan Standby' ? 'Data Center Pusat' : p.campus),
            status: ownerName === 'Kartu Cadangan Standby' ? 'Belum Ditautkan' : p.status === 'Belum Ditautkan' ? 'Aktif' : p.status,
        }));
    };

    const handleSaveManage = (e) => {
        e.preventDefault();
        if (!selectedCard || !manageForm) return;
        runLocked(() => {
            const safeChanges = {
                ...manageForm,
                uid: sanitizeCode(manageForm.uid, 32) || selectedCard.uid,
                owner: sanitizeText(manageForm.owner, 120),
                block_reason: sanitizeText(manageForm.block_reason, 200),
            };
            dispatch(updateRfidCard({ uid: selectedCard.uid, changes: safeChanges }));
            toast.success(`Konfigurasi kartu RFID ${safeChanges.uid} (${safeChanges.status}) berhasil disimpan.`);
            setSelectedCard(null);
        });
    };

    const handleUnlinkCard = () => {
        if (!selectedCard || !manageForm) return;
        runLocked(() => {
            dispatch(unlinkRfidCard(selectedCard.uid));
            toast.info(`Tautan kepemilikan kartu ${selectedCard.uid} dilepas ke stok cadangan.`);
            setSelectedCard(null);
        });
    };

    const handleToggleBlockCard = () => {
        if (!selectedCard || !manageForm) return;
        runLocked(() => {
            const nextBlocked = manageForm.status !== 'Terblokir';
            const updated = {
                ...manageForm,
                status: nextBlocked ? 'Terblokir' : 'Aktif',
                block_reason: nextBlocked ? sanitizeText(manageForm.block_reason, 200) || 'Diblokir administrator keamanan gerbang' : '',
            };
            dispatch(updateRfidCard({ uid: selectedCard.uid, changes: updated }));
            if (nextBlocked) {
                toast.warning(`Kartu ${selectedCard.uid} diblokir dari seluruh pembaca RFID.`);
            } else {
                toast.success(`Blokir kartu ${selectedCard.uid} dibuka kembali.`);
            }
            setSelectedCard(null);
        });
    };

    const handleCreateCard = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanUid = sanitizeCode(newCardForm.uid, 32);
            if (!cleanUid) {
                toast.error('UID kartu RFID wajib diisi atau dipindai melalui reader.');
                return;
            }
            const created = {
                ...newCardForm,
                uid: cleanUid,
                owner: sanitizeText(newCardForm.owner, 120),
                issued_at: '02 Des 2026',
                last_tap: 'Baru Didaftarkan',
                status: newCardForm.owner === 'Kartu Cadangan Standby' ? 'Belum Ditautkan' : 'Aktif',
                block_reason: '',
            };
            dispatch(addRfidCard(created));
            toast.success(`Kartu RFID ${created.uid} ditautkan ke ${created.owner}.`);
            setShowCreateModal(false);
            setNewCardForm({
                uid: '',
                owner: 'Aditya Bagus Saputra',
                role: 'Siswa (X RPL 1)',
                campus: 'Putra',
                type: 'Mifare Classic 1K',
                terminal: 'Gate Utama Putra (Inbound-01)',
                gates: ['Gate Utama Putra', 'Perpustakaan & Lab Kejuruan'],
            });
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'UID Kartu (Chip)',
                accessorKey: 'uid',
                cell: ({ row }) => (
                    <div>
                        <span className="font-mono font-bold text-slate-900">{row.original.uid}</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{row.original.type}</p>
                    </div>
                ),
            },
            {
                header: 'Pemilik Kartu',
                accessorKey: 'owner',
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.original.owner}</p>
                        <p className="text-[11px] text-slate-500">{row.original.role}</p>
                    </div>
                ),
            },
            {
                header: 'Unit SMK',
                accessorKey: 'campus',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Putra' ? 'blue' : getValue() === 'Putri' ? 'purple' : 'slate'}>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                header: 'Akses Gerbang & Tap Terakhir',
                accessorKey: 'last_tap',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-slate-700">{row.original.last_tap}</p>
                        <p className="text-[10px] text-slate-400">
                            {row.original.terminal} &bull; {row.original.gates?.length || 1} Gate
                        </p>
                    </div>
                ),
            },
            {
                header: 'Status Kartu',
                accessorKey: 'status',
                cell: ({ getValue }) => {
                    const val = getValue();
                    const tone = val === 'Aktif' ? 'emerald' : val === 'Belum Ditautkan' ? 'amber' : 'rose';
                    return (
                        <Badge tone={tone} dot>
                            {val}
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
        [],
    );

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
                title="Kartu RFID Siswa & Gate Control"
                description="Inventarisasi chip RFID Mifare siswa, penautan pemilik baru, pengaturan hak akses terminal gerbang, dan pemblokiran kartu hilang."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL KARTU TERDAFTAR" value={stats.rfid_terdaftar ?? 538} unit="Chip" subtitle={`Cakupan ${stats.rfid_coverage ?? '99.2%'}`} color="blue" icon={IdCard} />
                <StatCard title="TERTAUT AKTIF" value={dynamicCounts.aktif} unit="Sampel Aktif" subtitle="Siap Tap Gerbang & Kantin" color="emerald" icon={ShieldCheck} />
                <StatCard title="CADANGAN STANDBY" value={dynamicCounts.standby} unit="Kosong" subtitle="Stok Pengganti Loket TU" color="orange" icon={CreditCard} />
                <StatCard title="KARTU TERBLOKIR" value={dynamicCounts.terblokir} unit="Terblokir" subtitle="Nonaktif / Laporan Hilang" color="purple" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Inventaris Chip & Penautan Kartu RFID"
                subtitle="Klik Kelola untuk mengganti pemilik, mengatur terminal gate, melepas tautan, atau memblokir kartu."
                countLabel="Kartu"
                searchPlaceholder="Cari UID RFID, nama siswa, atau terminal..."
                data={filteredCards}
                columns={columns}
                exportFilename="kartu-rfid-siswa.csv"
                filters={(
                    <Select
                        inlinePrefix="Status:"
                        size="sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Status' },
                            { value: 'Aktif', label: 'Aktif' },
                            { value: 'Belum Ditautkan', label: 'Belum Ditautkan' },
                            { value: 'Terblokir', label: 'Terblokir' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowCreateModal(true)}>
                        Tautkan Kartu Baru
                    </Button>
                )}
                onResetFilters={() => setStatusFilter('all')}
            />

            {/* Kelola Kartu RFID Modal */}
            <Modal
                open={Boolean(selectedCard && manageForm)}
                onClose={() => setSelectedCard(null)}
                title={`Kelola Kartu RFID — ${selectedCard?.uid}`}
                maxWidth="max-w-2xl"
            >
                {manageForm ? (
                    <form onSubmit={handleSaveManage} className="space-y-4 text-xs">
                        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-sm flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="text-[11px] text-slate-500">UID Chip Terdeteksi</p>
                                <p className="font-mono text-sm font-bold text-slate-900">{manageForm.uid}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge tone={manageForm.status === 'Aktif' ? 'emerald' : manageForm.status === 'Terblokir' ? 'rose' : 'amber'} dot>
                                    {manageForm.status}
                                </Badge>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    leftIcon={Radio}
                                    onClick={() => {
                                        const scanned = generateRandomUid();
                                        setManageForm((p) => ({ ...p, uid: scanned }));
                                        toast.info(`Reader mendeteksi UID pengganti: ${scanned}`);
                                    }}
                                >
                                    Scan Chip Baru
                                </Button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Combobox
                                label="Pemilik Kartu (Siswa / Cadangan)"
                                value={manageForm.owner}
                                onChange={(val) => handleOwnerChange(setManageForm, val)}
                                options={OWNER_PRESETS}
                            />
                            <Select
                                label="Status Kartu di Gerbang"
                                value={manageForm.status}
                                onChange={(e) => setManageForm((p) => ({ ...p, status: e.target.value }))}
                                options={[
                                    { value: 'Aktif', label: 'Aktif (Diizinkan Tap)' },
                                    { value: 'Belum Ditautkan', label: 'Belum Ditautkan (Cadangan)' },
                                    { value: 'Terblokir', label: 'Terblokir (Ditolak Gate)' },
                                ]}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Input
                                label="Kelas / Keterangan Pemilik"
                                value={manageForm.role}
                                onChange={(e) => setManageForm((p) => ({ ...p, role: e.target.value }))}
                            />
                            <Select
                                label="Unit Penempatan SMK"
                                value={manageForm.campus}
                                onChange={(e) => setManageForm((p) => ({ ...p, campus: e.target.value }))}
                                options={[
                                    { value: 'Putra', label: 'Putra' },
                                    { value: 'Putri', label: 'Putri' },
                                    { value: 'Data Center Pusat', label: 'Data Center Pusat' },
                                ]}
                            />
                            <Select
                                label="Tipe Chip RFID"
                                value={manageForm.type}
                                onChange={(e) => setManageForm((p) => ({ ...p, type: e.target.value }))}
                                options={[
                                    { value: 'Mifare Classic 1K', label: 'Mifare Classic 1K' },
                                    { value: 'Mifare Ultralight C', label: 'Mifare Ultralight C' },
                                    { value: 'Mifare DESFire EV2', label: 'Mifare DESFire EV2' },
                                ]}
                            />
                        </div>

                        {manageForm.status === 'Terblokir' ? (
                            <Input
                                label="Alasan Pemblokiran Kartu"
                                value={manageForm.block_reason}
                                onChange={(e) => setManageForm((p) => ({ ...p, block_reason: e.target.value }))}
                                placeholder="Contoh: Kartu hilang atau siswa mutasi keluar"
                            />
                        ) : null}

                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-slate-700">
                                Hak Akses Terminal Gate &amp; Ruangan
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {GATE_ACCESS_OPTIONS.map((gate) => {
                                    const checked = manageForm.gates.includes(gate);
                                    return (
                                        <label
                                            key={gate}
                                            className={`flex items-center gap-2.5 p-2.5 rounded-sm border cursor-pointer transition-colors ${
                                                checked
                                                    ? 'border-emerald-300 bg-emerald-50/60 text-slate-900'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleGateAccess(setManageForm, gate)}
                                                className="accent-emerald-700 w-3.5 h-3.5"
                                            />
                                            <span className="text-xs font-medium">{gate}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                            <div className="flex flex-wrap items-center gap-2">
                                <Button type="button" variant="secondary" size="sm" leftIcon={Unlink} onClick={handleUnlinkCard}>
                                    Putuskan Tautan
                                </Button>
                                <Button
                                    type="button"
                                    variant={manageForm.status === 'Terblokir' ? 'secondary' : 'danger'}
                                    size="sm"
                                    leftIcon={ShieldAlert}
                                    onClick={handleToggleBlockCard}
                                >
                                    {manageForm.status === 'Terblokir' ? 'Buka Blokir' : 'Blokir Kartu'}
                                </Button>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="secondary" size="sm" onClick={() => setSelectedCard(null)}>
                                    Batal
                                </Button>
                                <Button type="submit" variant="primary" size="sm">
                                    Simpan Perubahan
                                </Button>
                            </div>
                        </div>
                    </form>
                ) : null}
            </Modal>

            {/* + Tautkan Kartu Baru Modal */}
            <Modal
                open={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title="Registrasi & Tautkan Kartu RFID Baru"
                maxWidth="max-w-xl"
            >
                <form onSubmit={handleCreateCard} className="space-y-3.5">
                    <div className="flex items-end gap-2">
                        <Input
                            label="UID Chip RFID (Hexadecimal)"
                            required
                            value={newCardForm.uid}
                            onChange={(e) => setNewCardForm((p) => ({ ...p, uid: e.target.value.toUpperCase() }))}
                            placeholder="Contoh: A4:21:9B:08"
                            containerClassName="flex-1"
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            leftIcon={Radio}
                            onClick={() => {
                                const scanned = generateRandomUid();
                                setNewCardForm((p) => ({ ...p, uid: scanned }));
                                toast.info(`Reader USB menangkap UID: ${scanned}`);
                            }}
                        >
                            Simulasi Scan
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Combobox
                            label="Pilih Pemilik Kartu"
                            value={newCardForm.owner}
                            onChange={(val) => handleOwnerChange(setNewCardForm, val)}
                            options={OWNER_PRESETS}
                        />
                        <Select
                            label="Tipe Chip RFID"
                            value={newCardForm.type}
                            onChange={(e) => setNewCardForm((p) => ({ ...p, type: e.target.value }))}
                            options={[
                                { value: 'Mifare Classic 1K', label: 'Mifare Classic 1K' },
                                { value: 'Mifare Ultralight C', label: 'Mifare Ultralight C' },
                                { value: 'Mifare DESFire EV2', label: 'Mifare DESFire EV2' },
                            ]}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-700">
                            Terminal Gate yang Diizinkan
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {GATE_ACCESS_OPTIONS.map((gate) => {
                                const checked = newCardForm.gates.includes(gate);
                                return (
                                    <label
                                        key={gate}
                                        className={`flex items-center gap-2 p-2 rounded-sm border cursor-pointer text-xs ${
                                            checked ? 'border-emerald-300 bg-emerald-50/60' : 'border-slate-200 bg-white'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggleGateAccess(setNewCardForm, gate)}
                                            className="accent-emerald-700"
                                        />
                                        <span>{gate}</span>
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowCreateModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Daftarkan &amp; Aktifkan
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
