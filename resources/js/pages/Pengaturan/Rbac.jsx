import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { ShieldCheck, Users } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { invalidateRbacCache, setRbacCache, setRbacRoleDetailCache } from '../../store/slices/settingsSlice';

export default function PengaturanRbac() {
    const dispatch = useDispatch();
    const { loaded, roles, assignments, userOptions, summary, roleDetails } = useSelector((state) => state.settings.rbacCache);

    const [isLoading, setIsLoading] = useState(false);
    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [roleModalOpen, setRoleModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState(null);
    const [detailData, setDetailData] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const [assignForm, setAssignForm] = useState({
        user_id: '',
        rbac_role_id: '',
        unit_scope: 'Semua Unit',
    });

    const [roleForm, setRoleForm] = useState({
        role_code: '',
        role_name: '',
        scope_label: 'Unit Terbatas',
        permissions_text: 'kesiswaan.*, presensi.monitoring',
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

    const handleAssign = async (e) => {
        e.preventDefault();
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
                rbac_role_id: Number(assignForm.rbac_role_id),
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

    const handleCreateRole = async (e) => {
        e.preventDefault();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const permissions = roleForm.permissions_text
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

        const res = await fetch('/pengaturan/rbac/roles', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify({
                role_code: roleForm.role_code,
                role_name: roleForm.role_name,
                scope_label: roleForm.scope_label,
                permissions_json: permissions,
                description: roleForm.description,
            }),
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal membuat role.');
            return;
        }
        toast.success(json.message || 'Role baru dibuat.');
        setRoleModalOpen(false);
        setRoleForm({ role_code: '', role_name: '', scope_label: 'Unit Terbatas', permissions_text: '', description: '' });
        dispatch(invalidateRbacCache());
        fetchRbac(true);
    };

    const handleRevoke = async (row) => {
        if (!window.confirm(`Cabut role "${row.role_name}" dari "${row.user_name}"?`)) return;
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch(`/pengaturan/rbac/assign/${row.id}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf },
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal mencabut role.');
            return;
        }
        toast.success(json.message || 'Role dicabut.');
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

    const assignmentColumns = [
        {
            key: 'user_name',
            label: 'Pengguna',
            render: (row) => (
                <div>
                    <div className="font-semibold text-slate-800">{row.user_name}</div>
                    <div className="text-xs text-slate-500">{row.user_email}</div>
                </div>
            ),
        },
        { key: 'role_name', label: 'Role', render: (row) => <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">{row.role_name}</span> },
        { key: 'unit_scope', label: 'Cakupan Unit', render: (row) => <span className="text-xs text-slate-600">{row.unit_scope}</span> },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <button type="button" onClick={() => handleRevoke(row)} className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50">
                    Cabut
                </button>
            ),
        },
    ];

    return (
        <AppLayout title="Role & Hak Akses" breadcrumb={[{ label: 'Pengaturan', href: '/pengaturan' }, { label: 'Role & Hak Akses' }]}>
            <PageHeader
                variant="list"
                title="Role & Hak Akses"
                description="Pengaturan peran pengguna dan matriks izin modul sistem terpadu."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setRoleModalOpen(true)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                            + Buat Role Baru
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setAssignForm({
                                    user_id: userOptions[0]?.id ? String(userOptions[0].id) : '',
                                    rbac_role_id: roles[0]?.id ? String(roles[0].id) : '',
                                    unit_scope: 'Semua Unit',
                                });
                                setAssignModalOpen(true);
                            }}
                            className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                        >
                            + Tetapkan Role Pengguna
                        </button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="ROLE TERDAFTAR" value={summary.total_roles ?? roles.length} unit="Role" subtitle="Peran operasional aktif" color="blue" icon={ShieldCheck} />
                <StatCard title="PENGGUNA TEROTORISASI" value={summary.total_assignments ?? assignments.length} unit="Penugasan" subtitle="Akun dengan hak akses" color="emerald" icon={Users} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-800">Matriks Permission per Role</h3>
                {isLoading && !loaded ? (
                    <div className="mt-3 space-y-3">
                        {Array.from({ length: 3 }).map((_, idx) => (
                            <div key={idx} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                        ))}
                    </div>
                ) : (
                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                        {roles.map((r) => (
                            <div key={r.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-xs font-bold text-indigo-700">{r.role_code}</span>
                                    <button type="button" onClick={() => handleOpenRoleDetail(r)} className="text-xs font-semibold text-slate-600 hover:underline">
                                        Detail
                                    </button>
                                </div>
                                <div className="font-bold text-slate-900">{r.role_name}</div>
                                <div className="text-xs text-slate-500">{r.scope_label} • {r.users_count} pengguna</div>
                                <div className="flex flex-wrap gap-1 pt-1">
                                    {(r.permissions_json || []).map((perm) => (
                                        <span key={perm} className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700">
                                            {perm}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <DataTable columns={assignmentColumns} data={assignments} preferenceKey="pengaturan_rbac_columns" persistColumns emptyMessage="Belum ada penetapan role pengguna." />
            </div>

            {assignModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Tetapkan Role Pengguna</h3>
                        <form onSubmit={handleAssign} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Pengguna</label>
                                <select required value={assignForm.user_id} onChange={(e) => setAssignForm((f) => ({ ...f, user_id: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                    {userOptions.map((u) => (
                                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Role</label>
                                <select required value={assignForm.rbac_role_id} onChange={(e) => setAssignForm((f) => ({ ...f, rbac_role_id: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                    {roles.map((r) => (
                                        <option key={r.id} value={r.id}>{r.role_name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Cakupan Unit</label>
                                <input type="text" required value={assignForm.unit_scope} onChange={(e) => setAssignForm((f) => ({ ...f, unit_scope: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setAssignModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">Batal</button>
                                <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white">Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {roleModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Buat Role Baru</h3>
                        <form onSubmit={handleCreateRole} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Kode Role</label>
                                <input type="text" required value={roleForm.role_code} onChange={(e) => setRoleForm((f) => ({ ...f, role_code: e.target.value }))} placeholder="Contoh: STAF_TU" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Nama Role</label>
                                <input type="text" required value={roleForm.role_name} onChange={(e) => setRoleForm((f) => ({ ...f, role_name: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Permission (pisahkan dengan koma)</label>
                                <input type="text" required value={roleForm.permissions_text} onChange={(e) => setRoleForm((f) => ({ ...f, permissions_text: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Deskripsi</label>
                                <textarea rows={2} value={roleForm.description} onChange={(e) => setRoleForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setRoleModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">Batal</button>
                                <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white">Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {detailModalOpen && selectedRole && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">{selectedRole.role_name}</h3>
                        <div className="mt-3 text-sm text-slate-600">
                            {isLoadingDetail ? (
                                <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                            ) : (
                                <p className="rounded-xl bg-slate-50 p-3 text-slate-700">{detailData?.description || 'Tidak ada deskripsi role.'}</p>
                            )}
                        </div>
                        <div className="mt-5 flex justify-end">
                            <button type="button" onClick={() => setDetailModalOpen(false)} className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white">Tutup</button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
