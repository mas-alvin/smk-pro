import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Building2, Layers, Plus, Users, UserCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../components/ui';
import { addRombel } from '../../store/slices/academicSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../utils/security';

export default function AkademikRombel() {
    const dispatch = useDispatch();
    const { academicStats: stats, classes: classList } = useSelector((state) => state.academic);
    const { isLocked, runLocked } = useActionLock();
    const [campusFilter, setCampusFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [newForm, setNewForm] = useState({
        code: '',
        name: '',
        campus: 'Putra',
        homeroom: '',
        students_count: 30,
    });

    const filteredData = useMemo(
        () => classList.filter((item) => campusFilter === 'all' || item.campus === campusFilter),
        [classList, campusFilter],
    );

    const totalStudentsInClasses = useMemo(
        () => classList.reduce((sum, item) => sum + (Number(item.students_count) || 0), 0),
        [classList],
    );

    const putraRombelCount = useMemo(
        () => classList.filter((item) => item.campus === 'Putra').length,
        [classList],
    );

    const putriRombelCount = useMemo(
        () => classList.filter((item) => item.campus === 'Putri').length,
        [classList],
    );

    const columns = useMemo(
        () => [
            { header: 'Kode', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Nama Rombel', accessorKey: 'name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            {
                header: 'Unit SMK',
                accessorKey: 'campus',
                cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge>,
            },
            { header: 'Wali Kelas', accessorKey: 'homeroom' },
            { header: 'Siswa', accessorKey: 'students_count', cell: ({ getValue }) => <span className="font-mono font-bold text-emerald-700">{getValue()} Siswa</span> },
        ],
        [],
    );

    const handleSaveRombel = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanName = sanitizeText(newForm.name, 80);
            if (!cleanName) {
                toast.error('Nama rombel wajib diisi.');
                return;
            }
            const record = {
                code: sanitizeCode(newForm.code, 20) || `KLS-${classList.length + 1}`,
                name: cleanName,
                campus: newForm.campus === 'Putri' ? 'Putri' : 'Putra',
                homeroom: sanitizeText(newForm.homeroom, 100) || 'Ahmad Fauzi, S.Kom., M.T.',
                students_count: clampNumber(newForm.students_count, 1, 50, 30),
            };
            dispatch(addRombel(record));
            setShowModal(false);
            setNewForm({ code: '', name: '', campus: 'Putra', homeroom: '', students_count: 30 });
            toast.success(`Rombel "${record.name}" berhasil ditambahkan.`);
        });
    };

    return (
        <AppLayout
            title="Rombel (Kelas)"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Rombel (Kelas)' },
            ]}
        >
            <PageHeader variant="list" title="Rombel (Kelas)" description="Manajemen rombongan belajar aktif, penempatan wali kelas, dan kapasitas siswa per unit SMK." />

            {/* 4 StatCards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL ROMBEL" value={stats.total_classes ?? classList.length} unit="Rombel" subtitle="Putra & Putri Aktif" color="blue" icon={Layers} />
                <StatCard title="GURU WALI KELAS" value={classList.length || 18} unit="Wali" subtitle="Aktif membina kelas" color="emerald" icon={UserCheck} />
                <StatCard title="SISWA TERALOKASI" value={totalStudentsInClasses} unit="Siswa" subtitle="Total populasi dalam daftar" color="purple" icon={Users} />
                <StatCard title="KOMPOSISI UNIT SMK" value={`${putraRombelCount} / ${putriRombelCount}`} unit="Pa / Pi" subtitle="Sebaran Putra & Putri" color="orange" icon={Building2} />
            </div>

            <DataTable
                title="Daftar Rombongan Belajar (Rombel)"
                subtitle="Distribusi rombel per jurusan RPL, TKJ, dan Tata Busana."
                searchPlaceholder="Cari kode, nama kelas, wali..."
                data={filteredData}
                columns={columns}
                exportFilename="daftar-rombel-smk.csv"
                filters={(
                    <Select
                        inlinePrefix="Unit SMK:"
                        size="sm"
                        value={campusFilter}
                        onChange={(e) => setCampusFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Unit' },
                            { value: 'Putra', label: 'Unit SMK Putra' },
                            { value: 'Putri', label: 'Unit SMK Putri' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        Tambah Rombel
                    </Button>
                )}
                onResetFilters={() => setCampusFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Rombel Baru">
                <form onSubmit={handleSaveRombel} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Kode Rombel"
                            value={newForm.code}
                            onChange={(e) => setNewForm((p) => ({ ...p, code: e.target.value }))}
                            placeholder="XII-RPL-2"
                        />
                        <Input
                            label="Nama Rombel"
                            required
                            value={newForm.name}
                            onChange={(e) => setNewForm((p) => ({ ...p, name: e.target.value }))}
                            placeholder="Contoh: XII RPL 2"
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Unit SMK"
                            value={newForm.campus}
                            onChange={(e) => setNewForm((p) => ({ ...p, campus: e.target.value }))}
                            options={[
                                { value: 'Putra', label: 'Unit SMK Putra' },
                                { value: 'Putri', label: 'Unit SMK Putri' },
                            ]}
                        />
                        <Input
                            label="Kapasitas Siswa"
                            type="number"
                            min="1"
                            max="50"
                            value={newForm.students_count}
                            onChange={(e) => setNewForm((p) => ({ ...p, students_count: e.target.value }))}
                        />
                    </div>
                    <Input
                        label="Wali Kelas"
                        value={newForm.homeroom}
                        onChange={(e) => setNewForm((p) => ({ ...p, homeroom: e.target.value }))}
                        placeholder="Ahmad Fauzi, S.Kom., M.T."
                    />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Rombel</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
