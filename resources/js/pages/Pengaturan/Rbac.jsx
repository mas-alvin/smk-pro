import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Edit3, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Button, Checkbox, Input, Select, Textarea } from '../../components/ui';
import { invalidateRbacCache, setRbacCache, setRbacRoleDetailCache } from '../../store/slices/settingsSlice';

export default function PengaturanRbac() {
    const dispatch = useDispatch();
    const { loaded, roles, assignments, userAssignments = [], userOptions, permissionCatalog = [], summary, roleDetails } = useSelector(
        (state) => state.settings.rbacCache,
    );

    const [isLoading, setIsLoading] = useState(false);
    const [isSyncingPersonnel, setIsSyncingPersonnel] = useState(false);
    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [roleModalOpen, setRoleModalOpen] = useState(false);
    const [editingRoleId, setEditingRoleId] = useState(null);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [assignForm, setAssignForm] = useState({
        user_id: '',
        rbac_role_ids: [],
        unit_scope: 'Semua Unit',
    });

    const [roleForm, setRoleForm] = useState({
        role_code: '',
        role_name: '',
        scope_label: 'Unit Terbatas',
        permissions: [],
        custom_permissions_text: '',
        description: '',
    });

    const fetchRbac = useCallback(async (force = false) => {
        if (!force && loaded) return;
        setIsLoading(true);
        try {
            const res = await fetch('/pengaturan/rbac/records', { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat data RBAC.');
            const json = await res.json();
            dispatch(setRbacCache(json));
        } catch (err) {
            toast.error(err.message || 'Gagal memuat data.');
        } finally {
            setIsLoading(false);
        }
    }, [loaded, dispatch]);

    useEffect(() => {
        fetchRbac(false);
    }, [fetchRbac]);

    const catalogKeys = useMemo(
        () =>
            new Set(
                (permissionCatalog || []).flatMap((group) =>
                    Array.isArray(group.menus)
                        ? group.menus.flatMap((m) => (m.features || []).map((f) => f.key))
                        : (group.permissions || []).map((p) => p.key),
                ),
            ),
        [permissionCatalog],
    );

    const openCreateRoleModal = () => {
        setEditingRoleId(null);
        setRoleForm({
            role_code: '',
            role_name: '',
            scope_label: 'Unit Terbatas',
            permissions: ['dashboard.view'],
            custom_permissions_text: '',
            description: '',
        });
        setRoleModalOpen(true);
    };

    const openEditRoleModal = async (role) => {
        setEditingRoleId(role.id);
        const existingPerms = Array.isArray(role.permissions_json) ? role.permissions_json : [];
        const checkedInCatalog = existingPerms.filter((p) => catalogKeys.has(p));
        const customOnly = existingPerms.filter((p) => !catalogKeys.has(p));

        let description = roleDetails[role.id]?.description ?? role.description ?? '';
        if (!roleDetails[role.id]) {
            try {
                const res = await fetch(`/pengaturan/rbac/roles/${role.id}`, { headers: { Accept: 'application/json' } });
                if (res.ok) {
                    const json = await res.json();
                    dispatch(setRbacRoleDetailCache({ id: role.id, detail: json.data }));
                    description = json.data?.description ?? description;
                }
            } catch {
                // Abaikan gagal fetch deskripsi opsional saat membuka form edit
            }
        }

        setRoleForm({
            role_code: role.role_code || '',
            role_name: role.role_name || '',
            scope_label: role.scope_label || 'Unit Terbatas',
            permissions: checkedInCatalog.length > 0 || catalogKeys.size === 0 ? checkedInCatalog : existingPerms,
            custom_permissions_text: catalogKeys.size > 0 ? customOnly.join(', ') : '',
            description: description || '',
        });
        setRoleModalOpen(true);
    };

    const togglePermission = (key) => {
        setRoleForm((prev) => ({
            ...prev,
            permissions: prev.permissions.includes(key)
                ? prev.permissions.filter((p) => p !== key)
                : [...prev.permissions, key],
        }));
    };

    const toggleAllGroupPermissions = (group) => {
        const keys = Array.isArray(group.menus)
            ? group.menus.flatMap((m) => (m.features || []).map((f) => f.key))
            : (group.permissions || []).map((p) => p.key);
        const allChecked = keys.every((k) => roleForm.permissions.includes(k));
        setRoleForm((prev) => ({
            ...prev,
            permissions: allChecked
                ? prev.permissions.filter((p) => !keys.includes(p))
                : Array.from(new Set([...prev.permissions, ...keys])),
        }));
    };

    const toggleMenuPermissions = (menu, mode = 'all') => {
        const features = menu.features || [];
        const allKeys = features.map((f) => f.key);
        if (mode === 'view') {
            const viewKeys = features.filter((f) => f.action === 'view' || f.key.endsWith('.view')).map((f) => f.key);
            setRoleForm((prev) => ({
                ...prev,
                permissions: Array.from(new Set([...prev.permissions.filter((p) => !allKeys.includes(p)), ...viewKeys])),
            }));
            return;
        }
        const allChecked = allKeys.every((k) => roleForm.permissions.includes(k));
        setRoleForm((prev) => ({
            ...prev,
            permissions: allChecked
                ? prev.permissions.filter((p) => !allKeys.includes(p))
                : Array.from(new Set([...prev.permissions, ...allKeys])),
        }));
    };

    const toggleAssignRole = (roleId) => {
        const idNum = Number(roleId);
        setAssignForm((prev) => ({
            ...prev,
            rbac_role_ids: prev.rbac_role_ids.includes(idNum)
                ? prev.rbac_role_ids.filter((id) => id !== idNum)
                : [...prev.rbac_role_ids, idNum],
        }));
    };

    const handleSyncPersonnel = async () => {
        setIsSyncingPersonnel(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/pengaturan/rbac/sync-personnel', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyinkronkan akun guru & staf.');
                return;
            }
            toast.success(json.message || 'Akun guru & staf disinkronkan.');
            dispatch(invalidateRbacCache());
            fetchRbac(true);
        } finally {
            setIsSyncingPersonnel(false);
        }
    };

    const handleAssign = async (e) => {
        e.preventDefault();
        if (!assignForm.rbac_role_ids || assignForm.rbac_role_ids.length === 0) {
            toast.error('Pilih minimal satu role untuk pengguna ini.');
            return;
        }
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch('/pengaturan/rbac/assign', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify({
                user_id: Number(assignForm.user_id),
                rbac_role_ids: assignForm.rbac_role_ids,
                unit_scope: assignForm.unit_scope,
            }),
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal menetapkan role.');
            return;
        }
        toast.success(json.message || 'Role ditetapkan.');
        setAssignModalOpen(false);
        dispatch(invalidateRbacCache());
        fetchRbac(true);
    };

    const handleSaveRole = async (e) => {
        e.preventDefault();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const customPerms = roleForm.custom_permissions_text
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        const permissions = Array.from(new Set([...roleForm.permissions, ...customPerms]));

        if (permissions.length === 0) {
            toast.error('Pilih minimal satu permission untuk role ini.');
            return;
        }

        const isEdit = Boolean(editingRoleId);
        const url = isEdit ? `/pengaturan/rbac/roles/${editingRoleId}` : '/pengaturan/rbac/roles';
        const method = isEdit ? 'PUT' : 'POST';

        const payload = isEdit
            ? {
                  role_name: roleForm.role_name,
                  scope_label: roleForm.scope_label,
                  permissions_json: permissions,
                  description: roleForm.description,
              }
            : {
                  role_code: roleForm.role_code,
                  role_name: roleForm.role_name,
                  scope_label: roleForm.scope_label,
                  permissions_json: permissions,
                  description: roleForm.description,
              };

        const res = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
            const firstErr = Object.values(json.errors || {})[0]?.[0];
            toast.error(firstErr || json.message || 'Gagal menyimpan role.');
            return;
        }
        toast.success(json.message || (isEdit ? 'Permission role berhasil diperbarui.' : 'Role baru dibuat.'));
        setRoleModalOpen(false);
        setEditingRoleId(null);
        dispatch(invalidateRbacCache());
        fetchRbac(true);
    };

    const handleRevokeUser = async (row) => {
        if (!window.confirm(`Cabut seluruh role dari "${row.user_name}"?`)) return;
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch(`/pengaturan/rbac/users/${row.user_id}/roles`, {
            method: 'DELETE',
            headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal mencabut role.');
            return;
        }
        toast.success(json.message || 'Role pengguna dicabut.');
        dispatch(invalidateRbacCache());
        fetchRbac(true);
    };

    const handleOpenRoleDetail = async (role) => {
        setSelectedRole(role);
        setDetailModalOpen(true);
        if (roleDetails[role.id]) {
            setDetailData(roleDetails[role.id]);
            return;
        }
        setIsLoadingDetail(true);
        setDetailData(null);
        try {
            const res = await fetch(`/pengaturan/rbac/roles/${role.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Gagal memuat deskripsi role.');
            const json = await res.json();
            dispatch(setRbacRoleDetailCache({ id: role.id, detail: json.data }));
            setDetailData(json.data);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail.');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const assignmentColumns = useMemo(
        () => [
            {
                id: 'user_name',
                accessorKey: 'user_name',
                header: 'Pengguna',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-800">{row.original.user_name}</div>
                        <div className="text-xs text-slate-500">{row.original.user_email}</div>
                    </div>
                ),
            },
            {
                id: 'roles',
                accessorFn: (row) => (row.roles || []).map((r) => r.role_name).join(', '),
                header: 'Role Aktif (Multi-Role)',
                cell: ({ row }) => (
                    <div className="flex flex-wrap gap-1">
                        {(row.original.roles || []).map((r) => (
                            <span
                                key={r.rbac_role_id}
                                className="rounded-sm bg-indigo-100 dark:bg-indigo-950/60 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80"
                            >
                                {r.role_name}
                            </span>
                        ))}
                    </div>
                ),
            },
            {
                id: 'unit_scope',
                accessorKey: 'unit_scope',
                header: 'Cakupan Unit',
                cell: ({ row }) => <span className="text-xs text-slate-600 dark:text-slate-300">{row.original.unit_scope}</span>,
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => {
                                setAssignForm({
                                    user_id: String(row.original.user_id),
                                    rbac_role_ids: (row.original.rbac_role_ids || []).map(Number),
                                    unit_scope: row.original.unit_scope || 'Semua Unit',
                                });
                                setAssignModalOpen(true);
                            }}
                            className="rounded-sm border border-emerald-600 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                        >
                            Edit Role
                        </button>
                        <button type="button" onClick={() => handleRevokeUser(row.original)} className="rounded-sm border border-rose-600 px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer">
                            Cabut
                        </button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Role & Hak Akses" breadcrumb={[{ label: 'Pengaturan', href: '/pengaturan' }, { label: 'Role & Hak Akses' }]}>
            <PageHeader
                variant="list"
                title="Role & Hak Akses"
                description="Pengaturan peran pengguna dan matriks izin modul sistem terpadu."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            leftIcon={RefreshCw}
                            loading={isSyncingPersonnel}
                            onClick={handleSyncPersonnel}
                        >
                            Sinkronkan Akun Guru &amp; Staf
                        </Button>
                        <Button type="button" variant="outline" onClick={openCreateRoleModal}>
                            + Buat Role Baru
                        </Button>
                        <Button
                            type="button"
                            onClick={() => {
                                const firstUid = userOptions[0]?.id ? String(userOptions[0].id) : '';
                                const existing = userAssignments.find((u) => String(u.user_id) === firstUid);
                                setAssignForm({
                                    user_id: firstUid,
                                    rbac_role_ids: existing ? existing.rbac_role_ids.map(Number) : (roles[0]?.id ? [Number(roles[0].id)] : []),
                                    unit_scope: existing?.unit_scope || 'Semua Unit',
                                });
                                setAssignModalOpen(true);
                            }}
                        >
                            + Tetapkan Role Pengguna
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="ROLE TERDAFTAR" value={summary.total_roles ?? roles.length} unit="Role" subtitle="Peran operasional aktif" color="blue" icon={ShieldCheck} />
                <StatCard title="PENGGUNA TEROTORISASI" value={summary.total_assignments ?? assignments.length} unit="Penugasan" subtitle="Akun dengan hak akses" color="emerald" icon={Users} />
            </div>

            <div className="rounded-sm border border-slate-200/90 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-800">Matriks Permission per Role</h3>
                    <span className="text-[11px] text-slate-500">Klik Edit Permission untuk mengubah hak akses per role.</span>
                </div>
                {isLoading && !loaded ? (
                    <div className="mt-3 space-y-3">
                        {Array.from({ length: 3 }).map((_, idx) => (
                            <div key={idx} className="h-16 animate-pulse rounded-sm bg-slate-100" />
                        ))}
                    </div>
                ) : (
                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                        {roles.map((r) => (
                            <div key={r.id} className="rounded-sm border border-slate-200 p-4 space-y-2 flex flex-col justify-between">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-xs font-bold text-indigo-700">{r.role_code}</span>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEditRoleModal(r)}
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                                            >
                                                <Edit3 className="w-3 h-3" />
                                                <span>Edit Permission</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleOpenRoleDetail(r)}
                                                className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                                            >
                                                Detail
                                            </button>
                                        </div>
                                    </div>
                                    <div className="font-bold text-slate-900 text-sm">{r.role_name}</div>
                                    <div className="text-xs text-slate-500">{r.scope_label} • {r.users_count} pengguna • {(r.permissions_json || []).length} permission</div>
                                    <div className="flex flex-wrap gap-1 pt-1 max-h-24 overflow-y-auto">
                                        {(r.permissions_json || []).map((perm) => (
                                            <span key={perm} className="rounded-sm bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700">
                                                {perm}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <DataTable
                title="Daftar Penugasan Multi-Role Pengguna"
                subtitle="Satu akun dapat memiliki satu atau lebih role sekaligus (gabungan hak akses)."
                columns={assignmentColumns}
                data={userAssignments.length > 0 ? userAssignments : assignments}
                loading={isLoading && !loaded}
                preferenceKey="pengaturan_rbac_columns"
                persistColumns
            />

            <Modal open={assignModalOpen} onClose={() => setAssignModalOpen(false)} title="Kelola Multi-Role Pengguna">
                <form onSubmit={handleAssign} className="space-y-4">
                    <Select
                        label="Pengguna"
                        required
                        value={assignForm.user_id}
                        onChange={(e) => {
                            const uid = e.target.value;
                            const existing = userAssignments.find((u) => String(u.user_id) === uid);
                            setAssignForm((f) => ({
                                ...f,
                                user_id: uid,
                                rbac_role_ids: existing ? existing.rbac_role_ids.map(Number) : [],
                                unit_scope: existing?.unit_scope || f.unit_scope || 'Semua Unit',
                            }));
                        }}
                        options={userOptions.map((u) => ({
                            value: String(u.id),
                            label: `${u.name} (${u.email})`,
                        }))}
                    />

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Pilih Role ({assignForm.rbac_role_ids.length} dipilih)
                            </span>
                            <span className="text-[11px] text-slate-500">Bisa centang lebih dari 1 role</span>
                        </div>
                        <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/30 p-3 space-y-2 max-h-56 overflow-y-auto">
                            {roles.map((r) => (
                                <Checkbox
                                    key={r.id}
                                    label={`${r.role_name} (${r.role_code})`}
                                    checked={assignForm.rbac_role_ids.includes(Number(r.id))}
                                    onChange={() => toggleAssignRole(r.id)}
                                />
                            ))}
                        </div>
                    </div>

                    <Input
                        label="Cakupan Unit"
                        required
                        value={assignForm.unit_scope}
                        onChange={(e) => setAssignForm((f) => ({ ...f, unit_scope: e.target.value }))}
                    />
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <Button type="button" variant="outline" onClick={() => setAssignModalOpen(false)}>Batal</Button>
                        <Button type="submit">Simpan Role Pengguna</Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={roleModalOpen}
                onClose={() => setRoleModalOpen(false)}
                title={editingRoleId ? `Edit Role & Permission (${roleForm.role_code})` : 'Buat Role Baru'}
                maxWidth="max-w-3xl"
            >
                <form onSubmit={handleSaveRole} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input
                            label="Kode Role"
                            required
                            disabled={Boolean(editingRoleId)}
                            value={roleForm.role_code}
                            onChange={(e) => setRoleForm((f) => ({ ...f, role_code: e.target.value }))}
                            placeholder="Contoh: STAF_TU"
                        />
                        <Input
                            label="Nama Role"
                            required
                            value={roleForm.role_name}
                            onChange={(e) => setRoleForm((f) => ({ ...f, role_name: e.target.value }))}
                        />
                        <Input
                            label="Cakupan Akses"
                            required
                            value={roleForm.scope_label}
                            onChange={(e) => setRoleForm((f) => ({ ...f, scope_label: e.target.value }))}
                            placeholder="Unit Terbatas / Global"
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-700">
                                Daftar Permission ({roleForm.permissions.length} dipilih)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRoleForm((f) => ({ ...f, permissions: Array.from(catalogKeys) }))}
                                    className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                                >
                                    Pilih Semua
                                </button>
                                <span className="text-slate-300">|</span>
                                <button
                                    type="button"
                                    onClick={() => setRoleForm((f) => ({ ...f, permissions: [] }))}
                                    className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                                >
                                    Kosongkan
                                </button>
                            </div>
                        </div>

                        <div className="max-h-[420px] overflow-y-auto rounded-sm border border-slate-200 dark:border-slate-700 p-3 space-y-4 bg-slate-50/40 dark:bg-slate-950/40">
                            {permissionCatalog.map((group) => {
                                const groupKeys = Array.isArray(group.menus)
                                    ? group.menus.flatMap((m) => (m.features || []).map((f) => f.key))
                                    : (group.permissions || []).map((p) => p.key);
                                const allSelected = groupKeys.length > 0 && groupKeys.every((k) => roleForm.permissions.includes(k));
                                const selectedGroupCount = groupKeys.filter((k) => roleForm.permissions.includes(k)).length;
                                const menus = Array.isArray(group.menus)
                                    ? group.menus
                                    : [{
                                          menu_key: group.group,
                                          menu: group.group,
                                          submenu: 'Menu',
                                          features: (group.permissions || []).map((p) => ({ key: p.key, label: p.label, action: 'manage' })),
                                      }];

                                return (
                                    <div key={group.group} className="rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-3">
                                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{group.group}</span>
                                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-sm bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                    {selectedGroupCount}/{groupKeys.length} fitur
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => toggleAllGroupPermissions(group)}
                                                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                            >
                                                {allSelected ? 'Batal Semua Modul' : 'Pilih Semua Modul'}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                            {menus.map((menu) => {
                                                const features = menu.features || [];
                                                const menuKeys = features.map((f) => f.key);
                                                const menuSelected = menuKeys.filter((k) => roleForm.permissions.includes(k)).length;
                                                const menuAll = menuKeys.length > 0 && menuSelected === menuKeys.length;
                                                const hasViewOption = features.some((f) => f.action === 'view' || f.key.endsWith('.view'));

                                                return (
                                                    <div key={menu.menu_key || menu.menu} className="rounded-sm border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-2.5 space-y-2">
                                                        <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800 pb-1.5">
                                                            <div className="min-w-0">
                                                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{menu.menu}</p>
                                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                                                    {menu.submenu} &bull; {menuSelected}/{menuKeys.length} aktif
                                                                </p>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                {hasViewOption && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => toggleMenuPermissions(menu, 'view')}
                                                                        className="text-[10px] font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                                                                        title="Hanya izinkan melihat halaman ini"
                                                                    >
                                                                        Lihat Saja
                                                                    </button>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleMenuPermissions(menu, 'all')}
                                                                    className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                                                >
                                                                    {menuAll ? 'Kosongkan' : 'Semua'}
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                                            {features.map((feat) => (
                                                                <Checkbox
                                                                    key={feat.key}
                                                                    label={feat.label}
                                                                    checked={roleForm.permissions.includes(feat.key)}
                                                                    onChange={() => togglePermission(feat.key)}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <Input
                        label="Permission Tambahan / Custom (Opsional, pisahkan dengan koma)"
                        value={roleForm.custom_permissions_text}
                        onChange={(e) => setRoleForm((f) => ({ ...f, custom_permissions_text: e.target.value }))}
                        placeholder="Contoh: kesiswaan.*, laporan.ekspor"
                    />

                    <Textarea
                        label="Deskripsi"
                        rows={2}
                        value={roleForm.description}
                        onChange={(e) => setRoleForm((f) => ({ ...f, description: e.target.value }))}
                    />

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setRoleModalOpen(false)}>Batal</Button>
                        <Button type="submit">{editingRoleId ? 'Simpan Perubahan' : 'Buat Role'}</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={detailModalOpen && Boolean(selectedRole)} onClose={() => setDetailModalOpen(false)} title={selectedRole?.role_name || 'Detail Role'}>
                <div className="space-y-3 text-xs text-slate-600">
                    {isLoadingDetail ? (
                        <div className="h-16 animate-pulse rounded-sm bg-slate-100" />
                    ) : (
                        <p className="rounded-sm bg-slate-50 p-3 text-slate-700 border border-slate-200">
                            {detailData?.description || 'Tidak ada deskripsi role.'}
                        </p>
                    )}
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        {selectedRole ? (
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                leftIcon={Edit3}
                                onClick={() => {
                                    setDetailModalOpen(false);
                                    openEditRoleModal(selectedRole);
                                }}
                            >
                                Edit Permission
                            </Button>
                        ) : null}
                        <Button type="button" size="sm" onClick={() => setDetailModalOpen(false)}>Tutup</Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
