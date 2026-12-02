import React, { useMemo, useState } from 'react';
import { Cloud, Lock, ShieldCheck, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

const ROLES = [
    { slug: 'wali_kelas', name: 'Wali Kelas', scope: 'Scoped per Rombel', users: 18 },
    { slug: 'guru_bk', name: 'Guru BK', scope: 'Unit SMK Putra / Putri', users: 4 },
    { slug: 'guru_mapel', name: 'Guru Mapel', scope: 'Jadwal Mengajar', users: 28 },
    { slug: 'admin_absensi', name: 'Admin Presensi', scope: 'Semua Unit SMK', users: 3 },
    { slug: 'super_admin', name: 'Super Admin Pusat', scope: 'Penuh Lintas Modul', users: 2 },
];

const PERM_ROWS = [
    { module: 'Akademik & Kalender Target PKL', v: true, c: true, e: true, d: false, a: true },
    { module: 'Presensi Siswa, Guru & Absensi Mapel', v: true, c: true, e: true, d: false, a: true },
    { module: 'Presensi RFID Gerbang, Jadwal & Otomatis', v: true, c: true, e: true, d: false, a: true },
    { module: 'Kesiswaan, Prestasi & Pelanggaran Poin', v: true, c: true, e: false, d: false, a: true },
    { module: 'RBAC & Multi-Role Pengguna Pusat', v: true, c: false, e: false, d: false, a: false },
];

const USER_ASSIGNMENTS = [
    { name: 'Ahmad Fauzi, S.Kom.', nip: '198804152015051001', modules: 'Akademik + Presensi Terpadu', roles: 'Wali Kelas (XII RPL 1) + Guru BK • Admin Presensi', campus: 'Putra & Putri', status: 'ACTIVE' },
    { name: 'Siti Aminah, M.Kom.', nip: '199002112016032004', modules: 'Akademik + Presensi Terpadu', roles: 'Wali Kelas (XI RPL 1) • Guru Mapel', campus: 'Putra', status: 'ACTIVE' },
    { name: 'H. Mulyadi, S.E.', nip: '197809102008011005', modules: 'Semua Modul Terpadu', roles: 'Super Admin Pusat • Kepala Unit SMK', campus: 'Putra & Putri', status: 'ACTIVE' },
    { name: 'Fatimah Zahra, M.Pd.', nip: '198905052015042001', modules: 'Akademik + Kesiswaan', roles: 'Wakakur • Wali Kelas (XI TB 1)', campus: 'Putri', status: 'ACTIVE' },
    { name: 'Ust. Fikri Hasan', nip: 'STF-2021009', modules: 'Kesiswaan + Presensi Otomatis', roles: 'Staf Kesiswaan • Petugas Piket', campus: 'Putra', status: 'ACTIVE' },
];

export default function PengaturanRbac() {
    const [activeRole, setActiveRole] = useState(ROLES[0]);
    const [campusFilter, setCampusFilter] = useState('all');
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    const filteredUsers = useMemo(
        () => USER_ASSIGNMENTS.filter((u) => campusFilter === 'all' || u.campus === campusFilter),
        [campusFilter],
    );

    const userColumns = useMemo(
        () => [
            { header: 'Pengguna & NIP', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] font-mono text-slate-400">{row.original.nip}</div></div> },
            { header: 'Modul Terhubung', accessorKey: 'modules' },
            { header: 'Role & Scope Penugasan (Multi-Role)', accessorKey: 'roles', cell: ({ getValue }) => <span className="inline-block px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">{getValue()}</span> },
            { header: 'Unit SMK', accessorKey: 'campus' },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{getValue()}</span> },
            { id: 'actions', header: 'Aksi', meta: { align: 'right' }, enableSorting: false, cell: ({ row }) => <button type="button" onClick={() => setSelectedUser(row.original)} className="text-xs text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer">Atur Multi-Role →</button> },
        ],
        [],
    );

    return (
        <AppLayout title="Role & Hak Akses" breadcrumb={[{ label: 'Akses & Sistem', href: '/pengaturan/setting' }, { label: 'Role & Hak Akses' }]}>
            <PageHeader variant="list" title="Role & Hak Akses (RBAC Terpusat)" description="Pengelolaan matriks permission per modul serta penugasan multi-role pengguna dalam sistem terpadu (Akademik, Kesiswaan, Presensi, dan Gerbang RFID)." />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="ROLE TERDAFTAR" value={8} unit="Role" subtitle="Hierarki otorisasi lembaga" color="emerald" icon={Lock} />
                <StatCard title="PERMISSION NODE" value={35} unit="Izin" subtitle="Lihat, Buat, Ubah, Hapus, Approve" color="blue" icon={ShieldCheck} />
                <StatCard title="PENGGUNA MULTI-ROLE" value={14} unit="Akun" subtitle="Aktif di > 1 role" color="purple" icon={Users} />
                <StatCard title="PORTAL WALI & CBT" value={2} unit="Client" subtitle="Integrasi OAuth 2.0" color="orange" icon={Cloud} />
            </div>

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                        <h2 className="font-bold text-slate-900 text-sm md:text-base">Matriks Permission per Role</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Pilih role di bawah untuk mengatur izin aksi per modul sistem terpadu.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setShowRoleModal(true)} className="px-3 py-1.5 rounded-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">
                            + Tambah Role
                        </button>
                        <button type="button" onClick={() => toast.success(`Matriks permission untuk role ${activeRole.name} tersimpan.`)} className="px-3.5 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                            Simpan Matrix Permission
                        </button>
                    </div>
                </div>

                <div className="px-4 sm:p-5 py-3 bg-slate-50/70 border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
                    {ROLES.map((role) => (
                        <button
                            key={role.slug}
                            type="button"
                            onClick={() => setActiveRole(role)}
                            className={`px-3 py-1.5 rounded-sm text-xs font-semibold border whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${activeRole.slug === role.slug ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                        >
                            <span>{role.name}</span>
                            <span className={`px-1.5 rounded-full text-[10px] ${activeRole.slug === role.slug ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'}`}>{role.users}</span>
                        </button>
                    ))}
                </div>

                <div className="p-4 sm:p-5 overflow-x-auto">
                    <div className="mb-3 text-xs text-slate-600 flex items-center justify-between">
                        <span><strong>{activeRole.name}</strong> &bull; {activeRole.scope}</span>
                        <span className="text-slate-400">{activeRole.users} pengguna aktif</span>
                    </div>
                    <table className="w-full text-left text-xs text-slate-600">
                        <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px]">
                            <tr>
                                <th className="px-4 py-2.5">Modul / Fitur</th>
                                <th className="px-4 py-2.5 text-center">Lihat</th>
                                <th className="px-4 py-2.5 text-center">Buat</th>
                                <th className="px-4 py-2.5 text-center">Ubah</th>
                                <th className="px-4 py-2.5 text-center">Hapus</th>
                                <th className="px-4 py-2.5 text-center">Approve</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {PERM_ROWS.map((row) => (
                                <tr key={row.module}>
                                    <td className="px-4 py-3 font-semibold text-slate-800">{row.module}</td>
                                    {[row.v, row.c, row.e, row.d, row.a].map((checked, idx) => (
                                        <td key={idx} className="px-4 py-3 text-center">
                                            <input type="checkbox" defaultChecked={checked} className="w-4 h-4 rounded text-emerald-600" />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <DataTable
                title="Daftar Penugasan Multi-Role Pengguna"
                subtitle="Satu akun guru dapat memegang lebih dari satu role (contoh: Wali Kelas + Guru BK + Admin Presensi)."
                searchPlaceholder="Cari nama pengguna, NIP, role..."
                data={filteredUsers}
                columns={userColumns}
                exportFilename="multi-role-pengguna.csv"
                filters={(
                    <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                        <option value="all">Semua Unit SMK</option>
                        <option value="Putra">Unit SMK Putra</option>
                        <option value="Putri">Unit SMK Putri</option>
                        <option value="Putra & Putri">Putra &amp; Putri</option>
                    </select>
                )}
                actions={(
                    <button type="button" onClick={() => setSelectedUser({ name: 'Pengguna Baru' })} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-xs font-semibold cursor-pointer">
                        + Tetapkan Role Pengguna
                    </button>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />

            <Modal open={showRoleModal} onClose={() => setShowRoleModal(false)} title="Tambah Role RBAC Baru">
                <div className="space-y-3">
                    <input type="text" placeholder="Contoh: Verifikator Magang Industri" className="w-full border border-slate-200 rounded-sm px-3 py-2" />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setShowRoleModal(false)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setShowRoleModal(false); toast.success('Role RBAC baru berhasil ditambahkan.'); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Role</button>
                    </div>
                </div>
            </Modal>

            <Modal open={Boolean(selectedUser)} onClose={() => setSelectedUser(null)} title="Atur Multi-Role Pengguna" subtitle={selectedUser?.name}>
                <div className="space-y-2.5">
                    {['Wali Kelas', 'Guru BK', 'Guru Pengampu Mapel', 'Admin Presensi & Gate', 'Staf Kesiswaan'].map((r) => (
                        <label key={r} className="flex items-center gap-2 p-2.5 rounded border border-slate-200">
                            <input type="checkbox" defaultChecked={selectedUser?.roles?.includes(r)} className="rounded text-emerald-600" />
                            <span className="font-medium text-slate-700">{r}</span>
                        </label>
                    ))}
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" onClick={() => setSelectedUser(null)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-sm font-semibold cursor-pointer">Batal</button>
                        <button type="button" onClick={() => { setSelectedUser(null); toast.success(`Multi-role untuk ${selectedUser?.name} diperbarui.`); }} className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-sm font-semibold cursor-pointer">Simpan Multi-Role</button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
