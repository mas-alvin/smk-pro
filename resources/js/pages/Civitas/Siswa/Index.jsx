import React, { useMemo, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Edit3, Eye, Home, IdCard, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Combobox, Input, Select } from '../../../components/ui';

export default function CivitasSiswaIndex({ stats = {}, students = [] }) {
    const { institution } = usePage().props;
    const terms = institution?.terms || {};
    const labelStudent = terms.student || 'Siswa';

    const [campusFilter, setCampusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [newStudent, setNewStudent] = useState({ name: '', nis: '', rombel: 'X RPL 1', campus: 'Putra' });

    const filteredStudents = useMemo(
        () =>
            students.filter((s) => {
                if (campusFilter !== 'all' && s.campus !== campusFilter) return false;
                if (typeFilter !== 'all' && s.type !== typeFilter) return false;
                return true;
            }),
        [students, campusFilter, typeFilter],
    );

    const columns = useMemo(
        () => [
            {
                header: `Identitas ${labelStudent}`,
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0">
                            {row.original.name?.charAt(0) || 'S'}
                        </div>
                        <div>
                            <Link href={`/civitas/siswa/${row.original.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                {row.original.name}
                            </Link>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                                <span
                                    className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                                        row.original.campus === 'Putra'
                                            ? 'bg-blue-50 text-blue-700'
                                            : 'bg-purple-50 text-purple-700'
                                    }`}
                                >
                                    {row.original.campus}
                                </span>
                                <span className="font-mono">NIS: {row.original.nis}</span>
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                header: 'Rombongan Belajar (Rombel)',
                accessorKey: 'rombel',
                cell: ({ getValue }) => (
                    <div>
                        <Badge tone="emerald" className="rounded-sm">
                            {getValue()}
                        </Badge>
                        <p className="text-[10px] text-slate-400 mt-1">Tingkat Aktif</p>
                    </div>
                ),
            },
            {
                header: 'Status Santri / Asrama',
                accessorKey: 'dorm',
                cell: ({ row }) => (
                    <div>
                        <Badge tone={row.original.type === 'Mukim' ? 'emerald' : 'slate'} dot>
                            {row.original.type}
                        </Badge>
                        <p className="text-[10px] text-slate-400 mt-1">{row.original.dorm}</p>
                    </div>
                ),
            },
            {
                header: 'Kartu RFID',
                accessorKey: 'rfid_uid',
                cell: ({ getValue }) => (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {getValue()}
                    </span>
                ),
            },
            {
                header: 'Status Siswa',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone="emerald" dot>
                        {getValue()}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                meta: { align: 'right' },
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="inline-flex items-center justify-end gap-1">
                        <Link
                            href={`/civitas/siswa/${row.original.id}`}
                            title="Lihat Profil Lengkap"
                            className="p-1.5 rounded-sm text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                            <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                            type="button"
                            title="Edit Data"
                            onClick={() => toast.info(`Membuka editor ${row.original.name}`)}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            title="Nonaktifkan Siswa"
                            onClick={() => toast.warning(`Konfirmasi arsip untuk ${row.original.name}`)}
                            className="p-1.5 rounded-sm text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ),
            },
        ],
        [labelStudent],
    );

    const handleSaveNew = (e) => {
        e.preventDefault();
        setShowModal(false);
        toast.success(`Data ${labelStudent.toLowerCase()} "${newStudent.name}" disimpan.`);
        setNewStudent({ name: '', nis: '', rombel: 'X RPL 1', campus: 'Putra' });
    };

    return (
        <AppLayout title={terms.student_directory || 'Direktori Siswa'} breadcrumb={[{ label: 'Beranda', href: '/admin/dashboard' }, { label: terms.student_directory || 'Direktori Siswa' }]}>
            <PageHeader
                variant="list"
                icon={Users}
                title={terms.student_directory || 'Direktori Siswa'}
                description={`Data induk ${labelStudent.toLowerCase()}, penempatan rombel, status mukim/asrama, dan pemetaan kartu RFID.`}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title={`TOTAL ${labelStudent.toUpperCase()}`} value={stats.total_siswa ?? 542} unit={labelStudent} subtitle="Putra & Putri Aktif" color="blue" icon={Users} />
                <StatCard title="ASRAMA / MUKIM" value={stats.santri_mukim ?? 420} unit={labelStudent} subtitle="Terdata di Asrama & Kos" color="emerald" icon={Home} />
                <StatCard title="KARTU RFID AKTIF" value={stats.rfid_terdaftar ?? 538} unit="Kartu" subtitle={`Cakupan ${stats.rfid_coverage ?? '99.2%'}`} color="purple" icon={IdCard} />
                <StatCard title="REGULER NON-MUKIM" value={stats.santri_non_mukim ?? 122} unit={labelStudent} subtitle="Pulang pergi" color="orange" icon={UserCheck} />
            </div>

            <DataTable
                title={`Buku Induk ${labelStudent} Terpadu`}
                subtitle="Klik baris atau ikon mata untuk melihat rincian profil SSO dan kartu RFID."
                countLabel={labelStudent}
                searchPlaceholder="Cari nama siswa, NIS, kelas, atau RFID..."
                data={filteredStudents}
                columns={columns}
                exportFilename="direktori-siswa.csv"
                filters={(
                    <>
                        <Select
                            inlinePrefix="Kampus:"
                            size="sm"
                            value={campusFilter}
                            onChange={(e) => setCampusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Kampus' },
                                { value: 'Putra', label: 'Putra' },
                                { value: 'Putri', label: 'Putri' },
                            ]}
                        />
                        <Select
                            inlinePrefix="Status:"
                            size="sm"
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Domisili' },
                                { value: 'Mukim', label: 'Mukim / Asrama' },
                                { value: 'Non-Mukim', label: 'Non-Mukim' },
                            ]}
                        />
                    </>
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        + Tambah {labelStudent}
                    </Button>
                )}
                onResetFilters={() => {
                    setCampusFilter('all');
                    setTypeFilter('all');
                }}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title={`Tambah Data ${labelStudent} Baru`}>
                <form onSubmit={handleSaveNew} className="space-y-3.5">
                    <Input
                        label={`Nama Lengkap ${labelStudent}`}
                        required
                        value={newStudent.name}
                        onChange={(e) => setNewStudent((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Aditya Bagus Saputra"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="NIS"
                            required
                            value={newStudent.nis}
                            onChange={(e) => setNewStudent((p) => ({ ...p, nis: e.target.value }))}
                            placeholder="2026001"
                        />
                        <Select
                            label="Kampus"
                            value={newStudent.campus}
                            onChange={(e) => setNewStudent((p) => ({ ...p, campus: e.target.value }))}
                            options={[
                                { value: 'Putra', label: 'Kampus Putra' },
                                { value: 'Putri', label: 'Kampus Putri' },
                            ]}
                        />
                    </div>
                    <Combobox
                        label="Rombongan Belajar (Rombel)"
                        value={newStudent.rombel}
                        onChange={(val) => setNewStudent((p) => ({ ...p, rombel: val }))}
                        options={[
                            { value: 'X RPL 1', label: 'X RPL 1', description: 'Rekayasa Perangkat Lunak' },
                            { value: 'XI RPL 1', label: 'XI RPL 1', description: 'Rekayasa Perangkat Lunak' },
                            { value: 'XII RPL 1', label: 'XII RPL 1', description: 'Rekayasa Perangkat Lunak' },
                            { value: 'XI TKJ 2', label: 'XI TKJ 2', description: 'Teknik Komputer Jaringan' },
                            { value: 'XI TB 1', label: 'XI TB 1', description: 'Tata Busana' },
                        ]}
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
