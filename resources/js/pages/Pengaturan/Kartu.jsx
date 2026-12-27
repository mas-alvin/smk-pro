import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, CreditCard, Edit3, Layers, Layout, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Checkbox, Input, Select, Textarea } from '../../components/ui';
import {
    invalidateCardTemplateCache,
    setCardTemplateDetailCache,
    setCardTemplatePageCache,
} from '../../store/slices/settingsSlice';
import { useActionLock } from '../../utils/security';
import { CARD_DIMENSIONS, DEFAULT_CARD_LAYOUTS, normalizeCardLayout } from '../../utils/cardLayout';

export default function PengaturanKartu() {
    const dispatch = useDispatch();
    const { runLocked } = useActionLock();
    const cachedPages = useSelector((state) => state.settings?.cardTemplateCache?.pages || {});
    const detailCache = useSelector((state) => state.settings?.cardTemplateCache?.details || {});
    const summary = useSelector((state) => state.settings?.cardTemplateCache?.summary || {});

    const [orientationFilter, setOrientationFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [name, setName] = useState('');
    const [orientation, setOrientation] = useState('LANDSCAPE');
    const [targetType, setTargetType] = useState('STUDENT');
    const [isActive, setIsActive] = useState(true);
    const [notes, setNotes] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [layoutConfig, setLayoutConfig] = useState(() => normalizeCardLayout(DEFAULT_CARD_LAYOUTS.LANDSCAPE, 'LANDSCAPE'));
    const [selectedField, setSelectedField] = useState('full_name');

    const abortRef = useRef(null);
    const seqRef = useRef(0);
    const previewBoxRef = useRef(null);
    const dragStateRef = useRef(null);
    const detailCacheRef = useRef(detailCache);
    const activeEditIdRef = useRef(null);

    useEffect(() => {
        detailCacheRef.current = detailCache;
    }, [detailCache]);

    const cacheKey = useMemo(() => `KARTU|${orientationFilter}|${page}|${perPage}|${searchQuery}`, [orientationFilter, page, perPage, searchQuery]);
    const activePageData = cachedPages[cacheKey];
    const items = activePageData?.items || [];
    const meta = activePageData?.meta || { current_page: 1, last_page: 1, per_page: perPage, total: 0 };

    const fetchTemplates = useCallback(async (force = false) => {
        if (!force && cachedPages[cacheKey]) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const seq = ++seqRef.current;

        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                orientation: orientationFilter,
                page: String(page),
                per_page: String(perPage),
            });
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const res = await fetch(`/pengaturan/kartu/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat template kartu.');
            const json = await res.json();
            if (seq !== seqRef.current) return;
            dispatch(
                setCardTemplatePageCache({
                    cacheKey,
                    items: json.data || [],
                    meta: json.meta || { current_page: page, last_page: 1, per_page: perPage, total: 0 },
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            if (seq === seqRef.current) setIsLoading(false);
        }
    }, [cacheKey, cachedPages, orientationFilter, page, perPage, searchQuery, dispatch]);

    useEffect(() => {
        fetchTemplates(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchTemplates]);

    useEffect(() => {
        const handlePointerMove = (e) => {
            const drag = dragStateRef.current;
            const box = previewBoxRef.current;
            if (!drag || !box) return;
            const rect = box.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
            const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;
            const nextX = Math.max(0, Math.min(95, Math.round(drag.startX + dxPct)));
            const nextY = Math.max(0, Math.min(95, Math.round(drag.startY + dyPct)));
            setLayoutConfig((prev) => ({
                ...prev,
                [drag.fieldKey]: {
                    ...prev[drag.fieldKey],
                    x: nextX,
                    y: nextY,
                },
            }));
        };
        const handlePointerUp = () => {
            dragStateRef.current = null;
        };
        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
        };
    }, []);

    const startDragElement = (e, fieldKey) => {
        e.stopPropagation();
        e.preventDefault();
        setSelectedField(fieldKey);
        const cfg = layoutConfig[fieldKey] || {};
        dragStateRef.current = {
            fieldKey,
            startClientX: e.clientX,
            startClientY: e.clientY,
            startX: Number(cfg.x ?? 0),
            startY: Number(cfg.y ?? 0),
        };
    };

    const openCreateModal = () => {
        activeEditIdRef.current = null;
        setEditingItem(null);
        setName('');
        setOrientation('LANDSCAPE');
        setTargetType('STUDENT');
        setIsActive(true);
        setNotes('');
        setImageFile(null);
        setPreviewUrl('');
        setLayoutConfig(normalizeCardLayout(DEFAULT_CARD_LAYOUTS.LANDSCAPE, 'LANDSCAPE'));
        setSelectedField('full_name');
        setModalOpen(true);
    };

    const openEditModal = async (row) => {
        activeEditIdRef.current = row.id;
        setEditingItem(row);
        setName(row.name);
        setOrientation(row.orientation);
        setTargetType(row.target_type);
        setIsActive(Boolean(row.is_active));
        setImageFile(null);
        setPreviewUrl(row.background_image_path || '');
        setSelectedField('full_name');
        setModalOpen(true);

        const cachedDetail = detailCacheRef.current?.[row.id];
        if (cachedDetail) {
            setLayoutConfig(normalizeCardLayout(cachedDetail.layout_config_json, row.orientation));
            setNotes(cachedDetail.notes || '');
        }

        try {
            const res = await fetch(`/pengaturan/kartu/${row.id}`, { headers: { Accept: 'application/json' } });
            if (res.ok && activeEditIdRef.current === row.id) {
                const json = await res.json();
                dispatch(setCardTemplateDetailCache({ id: row.id, detail: json.data }));
                setLayoutConfig(normalizeCardLayout(json.data.layout_config_json, row.orientation));
                setNotes(json.data.notes || '');
            }
        } catch {
            if (!cachedDetail && activeEditIdRef.current === row.id) {
                setLayoutConfig(normalizeCardLayout(DEFAULT_CARD_LAYOUTS[row.orientation], row.orientation));
            }
        }
    };

    const handleOrientationChange = (nextOrientation) => {
        setOrientation(nextOrientation);
        if (!editingItem) {
            setLayoutConfig(normalizeCardLayout(DEFAULT_CARD_LAYOUTS[nextOrientation], nextOrientation));
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImageFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const updateFieldProp = (fieldKey, prop, value) => {
        setLayoutConfig((prev) => ({
            ...prev,
            [fieldKey]: {
                ...prev[fieldKey],
                [prop]: value,
            },
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim()) {
            toast.error('Nama template kartu wajib diisi.');
            return;
        }
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const formData = new FormData();
            formData.append('name', name.trim());
            formData.append('orientation', orientation);
            formData.append('target_type', targetType);
            formData.append('is_active', isActive ? '1' : '0');
            formData.append('notes', notes);
            formData.append('layout_config_json', JSON.stringify(layoutConfig));
            if (imageFile) {
                formData.append('background_image', imageFile);
            }

            const url = editingItem ? `/pengaturan/kartu/${editingItem.id}` : '/pengaturan/kartu';
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: formData,
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan template kartu.');
                return;
            }
            toast.success(json.message || 'Template kartu disimpan.');
            activeEditIdRef.current = null;
            setModalOpen(false);
            dispatch(invalidateCardTemplateCache({ summary: json.summary }));
            if (json.data?.id) {
                dispatch(setCardTemplateDetailCache({
                    id: json.data.id,
                    detail: {
                        id: json.data.id,
                        layout_config_json: normalizeCardLayout(json.data.layout_config_json ?? layoutConfig, json.data.orientation ?? orientation),
                        notes: json.data.notes ?? notes,
                    },
                }));
            }
            fetchTemplates(true);
        });
    };

    const handleActivate = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/pengaturan/kartu/${row.id}/activate`, {
                method: 'PATCH',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal mengaktifkan template.');
                return;
            }
            toast.success(json.message || 'Template diaktifkan.');
            dispatch(invalidateCardTemplateCache({ summary: json.summary }));
            fetchTemplates(true);
        });
    };

    const handleDelete = (row) => {
        runLocked(async () => {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/pengaturan/kartu/${row.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menghapus template.');
                return;
            }
            toast.info(json.message || 'Template dihapus.');
            dispatch(invalidateCardTemplateCache({ summary: json.summary }));
            fetchTemplates(true);
        });
    };

    const openEditModalRef = useRef(openEditModal);
    const handleActivateRef = useRef(handleActivate);
    const handleDeleteRef = useRef(handleDelete);
    openEditModalRef.current = openEditModal;
    handleActivateRef.current = handleActivate;
    handleDeleteRef.current = handleDelete;

    const columns = useMemo(
        () => [
            {
                header: 'Template Kartu',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        {row.original.background_image_path ? (
                            <img src={row.original.background_image_path} alt={row.original.name} className="h-10 w-14 rounded-sm border border-slate-200 object-cover" />
                        ) : (
                            <div className="flex h-10 w-14 items-center justify-center rounded-sm border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400">
                                Default
                            </div>
                        )}
                        <div>
                            <div className="font-semibold text-slate-900">{row.original.name}</div>
                            <div className="text-[11px] text-slate-400">Target: {row.original.target_type}</div>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Orientasi',
                accessorKey: 'orientation',
                cell: ({ getValue }) => <Badge tone={getValue() === 'LANDSCAPE' ? 'blue' : 'purple'}>{getValue()}</Badge>,
            },
            {
                header: 'Status',
                accessorKey: 'is_active',
                cell: ({ row }) =>
                    row.original.is_active ? (
                        <Badge tone="emerald" dot>Template Aktif</Badge>
                    ) : (
                        <button type="button" onClick={() => handleActivateRef.current(row.original)} className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer">
                            Aktifkan
                        </button>
                    ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="xs" leftIcon={Edit3} onClick={() => openEditModalRef.current(row.original)}>
                            Atur Posisi
                        </Button>
                        <Button variant="ghost" size="xs" leftIcon={Trash2} className="text-rose-600 hover:bg-rose-50" onClick={() => handleDeleteRef.current(row.original)}>
                            Hapus
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const activeFieldConfig = layoutConfig[selectedField] || {};
    const photoCfg = layoutConfig.photo || {};
    const isPhotoBehind = photoCfg.layer === 'behind';
    const cardDim = CARD_DIMENSIONS[orientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE'];

    return (
        <AppLayout title="Manajemen Kartu" breadcrumb={[{ label: 'Manajemen Kartu' }]}>
            <PageHeader
                variant="list"
                title="Manajemen Template & Layout Kartu"
                description="Upload desain/bingkai kartu pelajar & guru, atur ukuran foto, QR Code, jurusan, TTL, serta layer foto di depan atau belakang bingkai."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL TEMPLATE" value={summary.total_templates ?? 0} unit="Desain" subtitle="Tersimpan di sistem" color="blue" icon={CreditCard} />
                <StatCard title="TEMPLATE AKTIF" value={summary.active_templates ?? 0} unit="Aktif" subtitle="Dipakai untuk cetak kartu" color="emerald" icon={CheckCircle2} />
                <StatCard title="ORIENTASI LANDSCAPE" value={summary.landscape_count ?? 0} unit="Desain" subtitle="86mm × 54mm" color="purple" icon={Layout} />
                <StatCard title="ORIENTASI PORTRAIT" value={summary.portrait_count ?? 0} unit="Desain" subtitle="54mm × 86mm" color="orange" icon={Layout} />
            </div>

            <DataTable
                title="Daftar Template Kartu"
                subtitle="Admin dapat mengaktifkan salah satu template Portrait atau Landscape untuk setiap target pengguna."
                searchPlaceholder="Cari nama template kartu..."
                data={items}
                columns={columns}
                loading={isLoading && !activePageData}
                serverSide
                serverMeta={{
                    currentPage: meta.current_page,
                    lastPage: meta.last_page,
                    perPage: meta.per_page,
                    total: meta.total,
                    searchValue: searchQuery,
                    onSearchChange: (val) => {
                        setSearchQuery(val);
                        setPage(1);
                    },
                    onPageChange: (next) => setPage(next),
                    onPerPageChange: (nextSize) => {
                        setPerPage(nextSize);
                        setPage(1);
                    },
                }}
                preferenceKey="pengaturan_kartu_columns"
                persistColumns
                exportFilename="template-kartu.csv"
                filters={(
                    <Select
                        inlinePrefix="Orientasi:"
                        size="sm"
                        value={orientationFilter}
                        onChange={(e) => {
                            setOrientationFilter(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: 'all', label: 'Semua Orientasi' },
                            { value: 'LANDSCAPE', label: 'Landscape' },
                            { value: 'PORTRAIT', label: 'Portrait' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Upload &amp; Buat Template Kartu
                    </Button>
                )}
                onResetFilters={() => {
                    setOrientationFilter('all');
                    setSearchQuery('');
                    setPage(1);
                }}
            />

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingItem ? 'Atur Layout Template Kartu' : 'Upload Template Kartu Baru'} maxWidth="max-w-5xl">
                <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-6 space-y-3.5">
                        <Input label="Nama Template" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Kartu Pelajar SMK 2026" />
                        <div className="grid grid-cols-2 gap-3">
                            <Select
                                label="Orientasi Kartu"
                                value={orientation}
                                onChange={(e) => handleOrientationChange(e.target.value)}
                                options={[
                                    { value: 'LANDSCAPE', label: 'Landscape (Mendatar)' },
                                    { value: 'PORTRAIT', label: 'Portrait (Tegak)' },
                                ]}
                            />
                            <Select
                                label="Target Kartu"
                                value={targetType}
                                onChange={(e) => setTargetType(e.target.value)}
                                options={[
                                    { value: 'STUDENT', label: 'Siswa' },
                                    { value: 'TEACHER', label: 'Guru' },
                                    { value: 'STAFF', label: 'Staf / Pengurus' },
                                ]}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                                Upload Desain / Bingkai Kartu (PNG Transparan / JPG / WEBP)
                            </label>
                            <label className="flex cursor-pointer items-center gap-2 rounded-sm border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100">
                                <Upload className="w-4 h-4 text-teal-700 dark:text-emerald-400 shrink-0" />
                                <span className="truncate">{imageFile ? imageFile.name : 'Pilih file desain / bingkai PNG...'}</span>
                                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
                            </label>
                        </div>

                        <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Pengaturan Elemen</span>
                                <Select
                                    size="sm"
                                    value={selectedField}
                                    onChange={(e) => setSelectedField(e.target.value)}
                                    options={Object.entries(layoutConfig).map(([k, v]) => ({ value: k, label: v.label }))}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <Input
                                    label={`Posisi X (${activeFieldConfig.x ?? 0}%)`}
                                    type="number"
                                    min="0"
                                    max="95"
                                    value={activeFieldConfig.x ?? 0}
                                    onChange={(e) => updateFieldProp(selectedField, 'x', Number(e.target.value))}
                                />
                                <Input
                                    label={`Posisi Y (${activeFieldConfig.y ?? 0}%)`}
                                    type="number"
                                    min="0"
                                    max="95"
                                    value={activeFieldConfig.y ?? 0}
                                    onChange={(e) => updateFieldProp(selectedField, 'y', Number(e.target.value))}
                                />
                            </div>

                            {selectedField === 'photo' ? (
                                <div className="space-y-3 pt-1 border-t border-slate-200/70 dark:border-slate-700">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <Input
                                                label={`Lebar Foto (${activeFieldConfig.width ?? 24}%)`}
                                                type="number"
                                                min="8"
                                                max="100"
                                                value={activeFieldConfig.width ?? 24}
                                                onChange={(e) => updateFieldProp('photo', 'width', Number(e.target.value))}
                                            />
                                            <input
                                                type="range"
                                                min="8"
                                                max="100"
                                                value={activeFieldConfig.width ?? 24}
                                                onChange={(e) => updateFieldProp('photo', 'width', Number(e.target.value))}
                                                className="w-full accent-emerald-600 cursor-pointer"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Input
                                                label={`Tinggi Foto (${activeFieldConfig.height ?? 44}%)`}
                                                type="number"
                                                min="8"
                                                max="100"
                                                value={activeFieldConfig.height ?? 44}
                                                onChange={(e) => updateFieldProp('photo', 'height', Number(e.target.value))}
                                            />
                                            <input
                                                type="range"
                                                min="8"
                                                max="100"
                                                value={activeFieldConfig.height ?? 44}
                                                onChange={(e) => updateFieldProp('photo', 'height', Number(e.target.value))}
                                                className="w-full accent-emerald-600 cursor-pointer"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                                        <Input
                                            label={`Lengkungan Sudut (${activeFieldConfig.borderRadius ?? 6}%)`}
                                            type="number"
                                            min="0"
                                            max="50"
                                            value={activeFieldConfig.borderRadius ?? 6}
                                            onChange={(e) => updateFieldProp('photo', 'borderRadius', Number(e.target.value))}
                                            hint="0% kotak, 50% oval/bulat"
                                        />
                                        <div className="space-y-1.5">
                                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                                                Urutan Layer Foto Profil
                                            </label>
                                            <div className="grid grid-cols-2 gap-1.5">
                                                {[
                                                    { value: 'above', label: 'Di Atas Template' },
                                                    { value: 'behind', label: 'Di Belakang Bingkai' },
                                                ].map((opt) => {
                                                    const active = (activeFieldConfig.layer || 'above') === opt.value;
                                                    return (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => updateFieldProp('photo', 'layer', opt.value)}
                                                            className={`inline-flex items-center justify-center gap-1 px-2 py-2 rounded-sm border text-[11px] font-semibold transition-colors cursor-pointer ${
                                                                active
                                                                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                                                            }`}
                                                        >
                                                            <Layers className="w-3 h-3 shrink-0" />
                                                            <span className="truncate">{opt.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                                Pilih &ldquo;Di Belakang Bingkai&rdquo; jika desain template memakai PNG lubang transparan.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : selectedField === 'qr_code' ? (
                                <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-700">
                                    <Input
                                        label={`Ukuran QR Code (${activeFieldConfig.size ?? 52} px)`}
                                        type="number"
                                        min="24"
                                        max="140"
                                        value={activeFieldConfig.size ?? 52}
                                        onChange={(e) => updateFieldProp('qr_code', 'size', Number(e.target.value))}
                                    />
                                    <input
                                        type="range"
                                        min="24"
                                        max="140"
                                        value={activeFieldConfig.size ?? 52}
                                        onChange={(e) => updateFieldProp('qr_code', 'size', Number(e.target.value))}
                                        className="w-full accent-emerald-600 cursor-pointer"
                                    />
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3 items-center">
                                    <Input
                                        label="Ukuran Font (px)"
                                        type="number"
                                        min="7"
                                        max="32"
                                        value={activeFieldConfig.fontSize ?? 11}
                                        onChange={(e) => updateFieldProp(selectedField, 'fontSize', Number(e.target.value))}
                                    />
                                    <Input
                                        label="Warna Teks"
                                        type="color"
                                        value={activeFieldConfig.color || '#0f172a'}
                                        onChange={(e) => updateFieldProp(selectedField, 'color', e.target.value)}
                                    />
                                </div>
                            )}

                            <Checkbox
                                label="Tampilkan elemen ini di kartu"
                                checked={Boolean(activeFieldConfig.visible)}
                                onChange={(e) => updateFieldProp(selectedField, 'visible', e.target.checked)}
                            />
                        </div>

                        <Checkbox label="Jadikan template aktif untuk target ini" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                        <Textarea label="Catatan Desain" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>

                    <div className="lg:col-span-6 flex flex-col items-center justify-center rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-950/60 p-4">
                        <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <span>Pratinjau Kartu ({orientation})</span>
                            {isPhotoBehind ? (
                                <Badge tone="emerald">Foto di Belakang Bingkai</Badge>
                            ) : (
                                <Badge tone="slate">Foto di Atas Template</Badge>
                            )}
                        </div>

                        <div
                            ref={previewBoxRef}
                            className="relative overflow-hidden rounded-sm border border-slate-300 dark:border-slate-700 bg-white shadow-md select-none"
                            style={{
                                width: `${cardDim.width}px`,
                                height: `${cardDim.height}px`,
                            }}
                        >
                            {/* Base gradient fallback jika belum upload template */}
                            {!previewUrl ? (
                                <div
                                    className="absolute inset-0 z-0 pointer-events-none"
                                    style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 60%, #e0f2fe 100%)' }}
                                />
                            ) : null}

                            {/* Layer Foto: di belakang bingkai (z-10) atau di atas template (z-20) */}
                            {photoCfg.visible ? (
                                <div
                                    onPointerDown={(e) => startDragElement(e, 'photo')}
                                    style={{
                                        left: `${photoCfg.x ?? 7}%`,
                                        top: `${photoCfg.y ?? 22}%`,
                                        width: `${photoCfg.width ?? 24}%`,
                                        height: `${photoCfg.height ?? 44}%`,
                                        borderRadius: `${photoCfg.borderRadius ?? 6}%`,
                                    }}
                                    className={`absolute flex cursor-move items-center justify-center border bg-slate-200/95 text-[10px] font-bold text-slate-700 overflow-hidden ${
                                        isPhotoBehind ? 'z-10' : 'z-20'
                                    } ${selectedField === 'photo' ? 'ring-2 ring-teal-500' : 'border-slate-300'}`}
                                >
                                    FOTO
                                </div>
                            ) : null}

                            {/* Gambar Template / Bingkai: z-20 bila foto di belakang bingkai, z-0 bila di belakang foto */}
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="Preview Template Kartu"
                                    className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                                        isPhotoBehind ? 'z-20' : 'z-0'
                                    }`}
                                />
                            ) : null}

                            {/* Hitbox bantu saat Foto di belakang bingkai & sedang dipilih */}
                            {photoCfg.visible && isPhotoBehind && selectedField === 'photo' ? (
                                <div
                                    onPointerDown={(e) => startDragElement(e, 'photo')}
                                    style={{
                                        left: `${photoCfg.x ?? 7}%`,
                                        top: `${photoCfg.y ?? 22}%`,
                                        width: `${photoCfg.width ?? 24}%`,
                                        height: `${photoCfg.height ?? 44}%`,
                                        borderRadius: `${photoCfg.borderRadius ?? 6}%`,
                                    }}
                                    title="Geser posisi foto di belakang bingkai"
                                    className="absolute z-30 cursor-move border-2 border-dashed border-teal-500 bg-teal-500/10"
                                />
                            ) : null}

                            {/* Teks & QR Code selalu di lapisan atas (z-30) */}
                            {Object.entries(layoutConfig).map(([key, cfg]) => {
                                if (!cfg.visible || key === 'photo') return null;
                                if (key === 'qr_code') {
                                    const qrPx = Number(cfg.size ?? 52);
                                    return (
                                        <div
                                            key={key}
                                            onPointerDown={(e) => startDragElement(e, key)}
                                            style={{
                                                left: `${cfg.x}%`,
                                                top: `${cfg.y}%`,
                                                width: `${qrPx}px`,
                                                height: `${qrPx}px`,
                                            }}
                                            className={`absolute z-30 flex cursor-move items-center justify-center rounded-sm border bg-white/95 text-[9px] font-mono font-bold text-slate-800 ${
                                                selectedField === key ? 'ring-2 ring-teal-500' : 'border-slate-300'
                                            }`}
                                        >
                                            QR
                                        </div>
                                    );
                                }
                                return (
                                    <div
                                        key={key}
                                        onPointerDown={(e) => startDragElement(e, key)}
                                        style={{
                                            left: `${cfg.x}%`,
                                            top: `${cfg.y}%`,
                                            fontSize: `${cfg.fontSize}px`,
                                            color: cfg.color,
                                        }}
                                        className={`absolute z-30 cursor-move font-semibold leading-tight max-w-[65%] px-1 rounded-sm ${
                                            selectedField === key ? 'ring-1 ring-teal-500 bg-white/70' : ''
                                        }`}
                                    >
                                        {cfg.sample}
                                    </div>
                                );
                            })}
                        </div>
                        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                            Klik atau seret elemen langsung pada pratinjau untuk mengubah posisi X/Y, atau atur ukuran &amp; urutan layer di panel kiri.
                        </p>
                    </div>

                    <div className="lg:col-span-12 pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                        <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
                        <Button type="submit">Simpan Template Kartu</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
