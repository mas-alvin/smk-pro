import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { ArrowRightLeft, GraduationCap, Plus, UserMinus, UserPlus } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/Textarea';
import Badge from '../../../components/ui/Badge';
import { addMutation } from '../../../store/slices/civitasSlice';
import { sanitizeCode, sanitizeText, useActionLock } from '../../../utils/security';

const INITIAL_FORM = {
    type: 'Mutasi Masuk',
    studentId: '',
    studentName: '',
    nisn: '',
    unit: 'Putra',
    targetClass: 'XI RPL 1',
    externalSchool: '',
    certificateNo: '',
    effectiveDate: '2026-12-02',
    status: 'Terverifikasi & Aktif',
    notes: '',
};

const MUTATION_STATUS_BADGES = {
    'Terverifikasi & Aktif': 'emerald',
    'Menunggu Surat Pengesahan': 'amber',
    'Selesai (Surat Keluar Diterbitkan)': 'blue',
    'Pindah Rombel Selesai': 'purple',
};

export default function CivitasSiswaMutasi() {
    const dispatch = useDispatch();
    const { stats, mutations, alumniHighlights, students } = useSelector((state) => state.civitas);
    const { classes = [] } = useSelector((state) => state.academic || {});
    const { runLocked } = useActionLock();

    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(INITIAL_FORM);

    const activeStudents = useMemo(
        () => students.filter((s) => s.status !== 'Mutasi Keluar' && s.status !== 'Lulus / Alumni'),
        [students],
    );

    const rombelOptions = useMemo(() => {
        const list = classes.length > 0
            ? classes.map((c) => c.name || c.class_name)
            : ['X RPL 1', 'X RPL 2', 'XI RPL 1', 'XII RPL 1', 'X TKJ 1', 'XI TKJ 2', 'X TB 1', 'XI TB 2', 'XII TB 1'];
        return Array.from(new Set(list)).map((name) => ({ value: name, label: name }));
    }, [classes]);

    const openCreateModal = () => {
        setForm({
            ...INITIAL_FORM,
            studentId: activeStudents[0]?.id || '',
        });
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const safeSchool = sanitizeText(form.externalSchool, { maxLength: 140 });
            const safeCert = sanitizeCode(form.certificateNo, { maxLength: 60 });
            const safeNotes = sanitizeText(form.notes, { maxLength: 300 });
            const selectedStudent = students.find((s) => s.id === form.studentId);

            if (form.type === 'Mutasi Masuk') {
                const cleanName = sanitizeText(form.studentName, { maxLength: 120 });
                const cleanNisn = sanitizeCode(form.nisn, { maxLength: 20 });
                if (!cleanName || !safeSchool) {
                    toast.error('Nama siswa dan sekolah asal wajib diisi untuk Mutasi Masuk.');
                    return;
                }

                const newId = `sis-mut-${Date.now()}`;
                const newStudent = {
                    id: newId,
                    nis: `2026${String(Math.floor(100 + Math.random() * 899))}`,
                    nisn: cleanNisn || `0089${String(Math.floor(100000 + Math.random() * 899999))}`,
                    name: cleanName,
                    gender: form.unit === 'Putri' ? 'P' : 'L',
                    campus: form.unit,
                    rombel: form.targetClass,
                    major: form.targetClass.includes('TB')
                        ? 'Tata Busana (TB)'
                        : form.targetClass.includes('TKJ')
                            ? 'Teknik Komputer & Jaringan (TKJ)'
                            : 'Rekayasa Perangkat Lunak (RPL)',
                    rfid_uid: 'Belum Ditautkan',
                    status: form.status === 'Terverifikasi & Aktif' ? 'Aktif' : 'Menunggu Verifikasi',
                    sso_account: `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@almujtama.sch.id`,
                    photo: null,
                    entry_year: '2026 / 2027',
                };

                dispatch(
                    addMutation({
                        id: `mut-${Date.now()}`,
                        name: cleanName,
                        nisn: newStudent.nisn,
                        type: 'Mutasi Masuk',
                        date: form.effectiveDate,
                        from_to: `Dari: ${safeSchool}`,
                        target_class: `${form.targetClass} (Unit SMK ${form.unit})`,
                        certificate_number: safeCert || '-',
                        status: form.status,
                        notes: safeNotes || 'Mutasi masuk dicatat oleh operator akademik.',
                        newStudent,
                    }),
                );
                toast.success(`Mutasi Masuk atas nama "${cleanName}" berhasil dicatat ke ${form.targetClass}.`);
            } else {
                if (!selectedStudent) {
                    toast.error('Silakan pilih siswa aktif terlebih dahulu.');
                    return;
                }
                if (form.type === 'Mutasi Keluar' && !safeSchool) {
                    toast.error('Nama sekolah tujuan wajib diisi untuk Mutasi Keluar.');
                    return;
                }

                const isKeluar = form.type === 'Mutasi Keluar';
                dispatch(
                    addMutation({
                        id: `mut-${Date.now()}`,
                        studentId: selectedStudent.id,
                        name: selectedStudent.name,
                        nisn: selectedStudent.nisn,
                        type: form.type,
                        date: form.effectiveDate,
                        from_to: isKeluar
                            ? `Ke: ${safeSchool}`
                            : `Dari: ${selectedStudent.rombel} (Unit SMK ${selectedStudent.campus})`,
                        target_class: isKeluar
                            ? `Kelas Asal: ${selectedStudent.rombel} (Unit SMK ${selectedStudent.campus})`
                            : `${form.targetClass} (Unit SMK ${form.unit})`,
                        certificate_number: safeCert || '-',
                        status: isKeluar ? 'Selesai (Surat Keluar Diterbitkan)' : 'Pindah Rombel Selesai',
                        notes: safeNotes || (isKeluar ? 'Surat mutasi keluar dan bebas tanggungan diterbitkan.' : 'Perpindahan rombel internal SMK.'),
                        nextRombel: form.targetClass,
                        nextCampus: form.unit,
                    }),
                );
                toast.success(`${form.type} untuk "${selectedStudent.name}" berhasil disimpan.`);
            }

            setShowModal(false);
        });
    };

    const columns = useMemo(
        () => [
            {
                header: 'Nama Siswa',
                accessorKey: 'name',
                cell: ({ row }) => (
                    <div>
                        <div className="font-semibold text-slate-900">{row.original.name}</div>
                        {row.original.nisn ? <div className="text-[11px] font-mono text-slate-400">NISN {row.original.nisn}</div> : null}
                    </div>
                ),
            },
            {
                header: 'Jenis Mutasi',
                accessorKey: 'type',
                cell: ({ getValue }) => {
                    const val = getValue();
                    const tone = val === 'Mutasi Masuk' ? 'emerald' : val === 'Mutasi Keluar' ? 'amber' : 'purple';
                    return <Badge tone={tone}>{val}</Badge>;
                },
            },
            { header: 'Tanggal', accessorKey: 'date' },
            {
                header: 'Asal / Tujuan',
                accessorKey: 'from_to',
                cell: ({ row }) => (
                    <div>
                        <div>{row.original.from_to}</div>
                        <div className="text-[11px] text-slate-400">{row.original.target_class}</div>
                    </div>
                ),
            },
            {
                header: 'No. Surat',
                accessorKey: 'certificate_number',
                cell: ({ getValue }) => <span className="font-mono text-[11px] text-slate-600">{getValue() || '-'}</span>,
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={MUTATION_STATUS_BADGES[getValue()] || 'blue'}>{getValue()}</Badge>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout
            title="Mutasi & Alumni"
            breadcrumb={[
                { label: 'Manajemen Siswa', href: '/civitas/siswa' },
                { label: 'Mutasi & Alumni' },
            ]}
        >
            <PageHeader
                variant="list"
                title="Mutasi & Alumni"
                description="Pencatatan mutasi masuk, mutasi keluar, perpindahan rombel unit SMK Putra/Putri, serta rekap kelulusan alumni."
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Catat Mutasi Siswa
                    </Button>
                )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="MUTASI MASUK" value={stats.mutasi_masuk ?? 14} unit="Siswa" subtitle="Tahun ajaran aktif" color="emerald" icon={UserPlus} />
                <StatCard title="MUTASI KELUAR" value={stats.mutasi_keluar ?? 3} unit="Siswa" subtitle="Terbit surat pindah" color="orange" icon={UserMinus} />
                <StatCard title="ALUMNI LULUS" value={stats.alumni_lulus ?? 168} unit="Alumni" subtitle="Angkatan terakhir" color="purple" icon={GraduationCap} />
            </div>

            <DataTable
                title="Riwayat Mutasi Siswa"
                subtitle="Verifikasi administrasi mutasi masuk, mutasi keluar, dan perpindahan rombel."
                searchPlaceholder="Cari nama, jenis mutasi, no surat..."
                data={mutations}
                columns={columns}
                exportFilename="mutasi-siswa.csv"
            />

            {alumniHighlights.map((al) => (
                <div key={al.generation} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-2 text-xs">
                    <h3 className="font-bold text-slate-800 text-sm">{al.generation} ({al.total_graduated} Lulusan)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-600">
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Bekerja:</strong> {al.kerja}</div>
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Kuliah:</strong> {al.kuliah}</div>
                        <div className="p-3 bg-slate-50 rounded border border-slate-100"><strong>Wirausaha:</strong> {al.wirausaha}</div>
                    </div>
                </div>
            ))}

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title="Catat Mutasi Siswa"
                subtitle="Pencatatan Mutasi Masuk, Mutasi Keluar, atau Pindah Rombel internal SMK."
                maxWidth="max-w-xl"
            >
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Jenis Mutasi"
                            required
                            value={form.type}
                            onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                            options={[
                                { value: 'Mutasi Masuk', label: 'Mutasi Masuk (Pindahan Luar)' },
                                { value: 'Mutasi Keluar', label: 'Mutasi Keluar (Pindah Sekolah)' },
                                { value: 'Pindah Rombel', label: 'Pindah Rombel Internal SMK' },
                            ]}
                        />
                        <Input
                            label="Tanggal Efektif"
                            type="date"
                            required
                            value={form.effectiveDate}
                            onChange={(e) => setForm((p) => ({ ...p, effectiveDate: e.target.value }))}
                        />
                    </div>

                    {form.type === 'Mutasi Masuk' ? (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Nama Lengkap Siswa"
                                    required
                                    value={form.studentName}
                                    onChange={(e) => setForm((p) => ({ ...p, studentName: e.target.value }))}
                                    placeholder="Contoh: Ahmad Dani Pratama"
                                />
                                <Input
                                    label="NISN Siswa"
                                    value={form.nisn}
                                    onChange={(e) => setForm((p) => ({ ...p, nisn: e.target.value }))}
                                    placeholder="0089112233"
                                />
                            </div>
                            <Input
                                label="Sekolah Asal"
                                required
                                value={form.externalSchool}
                                onChange={(e) => setForm((p) => ({ ...p, externalSchool: e.target.value }))}
                                placeholder="Contoh: SMK Negeri 1 Pamekasan"
                            />
                        </>
                    ) : (
                        <>
                            <Select
                                label="Pilih Siswa Aktif"
                                required
                                value={form.studentId}
                                onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                                options={activeStudents.map((s) => ({
                                    value: s.id,
                                    label: `${s.name} — ${s.rombel} (Unit SMK ${s.campus})`,
                                }))}
                            />
                            {form.type === 'Mutasi Keluar' ? (
                                <Input
                                    label="Sekolah Tujuan"
                                    required
                                    value={form.externalSchool}
                                    onChange={(e) => setForm((p) => ({ ...p, externalSchool: e.target.value }))}
                                    placeholder="Contoh: SMK Negeri 2 Bangkalan"
                                />
                            ) : null}
                        </>
                    )}

                    {form.type !== 'Mutasi Keluar' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select
                                label="Unit Penempatan SMK"
                                required
                                value={form.unit}
                                onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                                options={[
                                    { value: 'Putra', label: 'Unit SMK Putra' },
                                    { value: 'Putri', label: 'Unit SMK Putri' },
                                ]}
                            />
                            <Select
                                label="Rombel / Kelas Tujuan"
                                required
                                value={form.targetClass}
                                onChange={(e) => setForm((p) => ({ ...p, targetClass: e.target.value }))}
                                options={rombelOptions}
                            />
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                            label="Nomor Surat Pindah / SK"
                            value={form.certificateNo}
                            onChange={(e) => setForm((p) => ({ ...p, certificateNo: e.target.value }))}
                            placeholder="421.5/120/SMK-PRO/2026"
                        />
                        {form.type === 'Mutasi Masuk' ? (
                            <Select
                                label="Status Verifikasi"
                                value={form.status}
                                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                                options={[
                                    { value: 'Terverifikasi & Aktif', label: 'Terverifikasi & Aktif' },
                                    { value: 'Menunggu Surat Pengesahan', label: 'Menunggu Surat Pengesahan' },
                                ]}
                            />
                        ) : (
                            <div className="flex items-end">
                                <div className="w-full px-3 py-2 rounded-sm bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                                    <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                    <span>Status siswa di direktori akan diperbarui otomatis.</span>
                                </div>
                            </div>
                        )}
                    </div>

                    <Textarea
                        label="Catatan Administrasi & Bebas Tanggungan"
                        rows={2}
                        value={form.notes}
                        onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                        placeholder="Lampirkan keterangan berkas Dapodik, perpustakaan, atau alasan mutasi..."
                    />

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Catatan Mutasi
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
