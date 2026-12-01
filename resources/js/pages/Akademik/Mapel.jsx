import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Award, BookOpen, Clock, Layers, Plus, Sparkles, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../components/ui';
import { addSubject } from '../../store/slices/academicSlice';
import { clampNumber, sanitizeCode, sanitizeText, useActionLock } from '../../utils/security';

export default function AkademikMapel() {
    const dispatch = useDispatch();
    const { academicStats: stats, subjects: subjectList } = useSelector((state) => state.academic);
    const { runLocked } = useActionLock();
    const [typeFilter, setTypeFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [newMapel, setNewMapel] = useState({
        code: '',
        name: '',
        type: 'Kejuruan Produktif',
        hours: 4,
        lead_teacher: '',
    });

    const filteredData = useMemo(
        () => subjectList.filter((s) => typeFilter === 'all' || s.type === typeFilter),
        [subjectList, typeFilter],
    );

    const metrics = useMemo(() => {
        const productive = subjectList.filter((s) => s.type === 'Kejuruan Produktif').length;
        const national = subjectList.filter((s) => s.type !== 'Kejuruan Produktif').length;
        const totalHours = subjectList.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);
        const avgHours = subjectList.length > 0 ? (totalHours / subjectList.length).toFixed(1) : '0';
        return { productive, national, totalHours, avgHours };
    }, [subjectList]);

    const columns = useMemo(
        () => [
            { header: 'Kode Mapel', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-700">{getValue()}</span> },
            { header: 'Mata Pelajaran', accessorKey: 'name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            {
                header: 'Kelompok Kurikulum',
                accessorKey: 'type',
                cell: ({ getValue }) => (
                    <Badge tone={getValue() === 'Kejuruan Produktif' ? 'purple' : 'blue'}>
                        {getValue()}
                    </Badge>
                ),
            },
            { header: 'Jam / Minggu', accessorKey: 'hours', cell: ({ getValue }) => <span className="font-mono font-semibold text-emerald-700">{getValue()} JP</span> },
            { header: 'Guru Pengampu', accessorKey: 'lead_teacher' },
        ],
        [],
    );

    const handleSaveMapel = (e) => {
        e.preventDefault();
        runLocked(() => {
            const cleanName = sanitizeText(newMapel.name, 100);
            if (!cleanName) {
                toast.error('Nama mata pelajaran wajib diisi.');
                return;
            }
            const record = {
                code: sanitizeCode(newMapel.code, 20) || `MPL-${subjectList.length + 10}`,
                name: cleanName,
                type: newMapel.type,
                hours: clampNumber(newMapel.hours, 1, 16, 4),
                lead_teacher: sanitizeText(newMapel.lead_teacher, 100) || 'Ahmad Fauzi, S.Kom',
            };
            dispatch(addSubject(record));
            setShowModal(false);
            setNewMapel({ code: '', name: '', type: 'Kejuruan Produktif', hours: 4, lead_teacher: '' });
            toast.success(`Mata pelajaran "${record.name}" berhasil disimpan.`);
        });
    };

    return (
        <AppLayout
            title="Mata Pelajaran"
            breadcrumb={[
                { label: 'Kurikulum & KBM', href: '/akademik/jadwal' },
                { label: 'Mata Pelajaran' },
            ]}
        >
            <PageHeader variant="list" title="Mata Pelajaran" description="Daftar mata pelajaran kejuruan produktif & muatan nasional beserta guru pengampu utama." />

            {/* 6 StatCards Grid (2 existing + 4 additional statistics) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <StatCard title="TOTAL MATA PELAJARAN" value={stats.total_subjects ?? subjectList.length} unit="Mapel" subtitle="Kurikulum SMK Merdeka" color="emerald" icon={BookOpen} />
                <StatCard title="GURU PENGAMPU" value={stats.active_teachers ?? 28} unit="Guru" subtitle="Koordinator Mapel Aktif" color="blue" icon={Users} />
                <StatCard title="KEJURUAN PRODUKTIF" value={metrics.productive} unit="Mapel" subtitle="Kompetensi Keahlian Utama" color="purple" icon={Layers} />
                <StatCard title="MUATAN NASIONAL & KEJURUAN" value={metrics.national} unit="Mapel" subtitle="Normatif, Adaptif & Kewirausahaan" color="orange" icon={Award} />
                <StatCard title="TOTAL BEBAN JAM (JP)" value={metrics.totalHours} unit="JP/Minggu" subtitle="Akumulasi slot jam mengajar" color="blue" icon={Clock} />
                <StatCard title="RATA-RATA JAM / MAPEL" value={metrics.avgHours} unit="JP" subtitle="Distribusi alokasi jam per pekan" color="emerald" icon={Sparkles} />
            </div>

            <DataTable
                title="Daftar Mata Pelajaran & Guru Pengampu"
                subtitle="Terhubung dengan penjadwalan KBM dan Absensi Mapel."
                searchPlaceholder="Cari kode, nama mapel, guru..."
                data={filteredData}
                columns={columns}
                exportFilename="mata-pelajaran-smk.csv"
                filters={(
                    <Select
                        inlinePrefix="Kelompok:"
                        size="sm"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Kelompok' },
                            { value: 'Kejuruan Produktif', label: 'Kejuruan Produktif' },
                            { value: 'Muatan Nasional', label: 'Muatan Nasional' },
                            { value: 'Kejuruan', label: 'Kejuruan' },
                        ]}
                    />
                )}
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => setShowModal(true)}>
                        Tambah Mapel
                    </Button>
                )}
                onResetFilters={() => setTypeFilter('all')}
            />

            <Modal open={showModal} onClose={() => setShowModal(false)} title="Tambah Mata Pelajaran">
                <form onSubmit={handleSaveMapel} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Kode Mapel"
                            value={newMapel.code}
                            onChange={(e) => setNewMapel((p) => ({ ...p, code: e.target.value }))}
                            placeholder="RPL-302"
                        />
                        <Input
                            label="Beban Jam / Minggu (JP)"
                            type="number"
                            min="1"
                            max="12"
                            value={newMapel.hours}
                            onChange={(e) => setNewMapel((p) => ({ ...p, hours: e.target.value }))}
                        />
                    </div>
                    <Input
                        label="Nama Mata Pelajaran"
                        required
                        value={newMapel.name}
                        onChange={(e) => setNewMapel((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Contoh: Pemrograman Layanan Cloud"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Kelompok Kurikulum"
                            value={newMapel.type}
                            onChange={(e) => setNewMapel((p) => ({ ...p, type: e.target.value }))}
                            options={[
                                { value: 'Kejuruan Produktif', label: 'Kejuruan Produktif' },
                                { value: 'Muatan Nasional', label: 'Muatan Nasional' },
                                { value: 'Kejuruan', label: 'Kejuruan' },
                            ]}
                        />
                        <Input
                            label="Guru Pengampu Utama"
                            value={newMapel.lead_teacher}
                            onChange={(e) => setNewMapel((p) => ({ ...p, lead_teacher: e.target.value }))}
                            placeholder="Ahmad Fauzi, S.Kom"
                        />
                    </div>
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Mapel</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
