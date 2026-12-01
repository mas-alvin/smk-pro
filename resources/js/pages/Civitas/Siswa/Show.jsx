import React, { useMemo, useRef, useState } from 'react';
import {
    Award,
    Camera,
    CheckCircle2,
    Clock,
    Edit3,
    IdCard,
    Mail,
    MapPin,
    Phone,
    ShieldAlert,
    ShieldCheck,
    User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import DataTable from '../../../components/tables/DataTable';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Input, Select } from '../../../components/ui';

export default function CivitasSiswaShow({ student = {}, attendanceHistory = [], pointLogs = [] }) {
    const [activeTab, setActiveTab] = useState('biodata'); // biodata | attendance | points | rfid
    const [photoPreview, setPhotoPreview] = useState(student.photo || null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [profileForm, setProfileForm] = useState({
        name: student.name || '',
        phone: student.phone || '0852-3344-5566',
        address: student.address || '',
        guardian_name: student.guardian_name || '',
        guardian_phone: student.guardian_phone || '',
    });
    const fileInputRef = useRef(null);

    const initials = useMemo(() => {
        const parts = String(student.name || 'Siswa').trim().split(/\s+/);
        return parts
            .slice(0, 2)
            .map((p) => p.charAt(0).toUpperCase())
            .join('');
    }, [student.name]);

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            setPhotoPreview(reader.result);
            toast.success(`Foto profil ${student.name} diperbarui pada preview.`);
        };
        reader.readAsDataURL(file);
    };

    const attendanceColumns = useMemo(
        () => [
            { header: 'Tanggal', accessorKey: 'date', cell: ({ getValue }) => <span className="font-mono font-semibold text-slate-800">{getValue()}</span> },
            { header: 'Tap Masuk', accessorKey: 'tap_in', cell: ({ getValue }) => <span className="font-mono text-emerald-700 font-bold">{getValue()}</span> },
            { header: 'Tap Pulang', accessorKey: 'tap_out', cell: ({ getValue }) => <span className="font-mono text-slate-600">{getValue()}</span> },
            { header: 'Terminal Gate', accessorKey: 'terminal' },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: ({ getValue }) => (
                    <Badge tone={String(getValue()).includes('Terlambat') ? 'amber' : 'emerald'} dot>
                        {getValue()}
                    </Badge>
                ),
            },
        ],
        [],
    );

    const pointColumns = useMemo(
        () => [
            { header: 'Tanggal', accessorKey: 'date', cell: ({ getValue }) => <span className="font-mono text-slate-600">{getValue()}</span> },
            {
                header: 'Jenis',
                accessorKey: 'type',
                cell: ({ getValue }) => <Badge tone={getValue() === 'PRESTASI' ? 'emerald' : 'rose'}>{getValue()}</Badge>,
            },
            { header: 'Kategori', accessorKey: 'category', cell: ({ getValue }) => <span className="font-semibold text-slate-800">{getValue()}</span> },
            { header: 'Keterangan', accessorKey: 'description' },
            {
                header: 'Poin',
                accessorKey: 'points',
                cell: ({ row }) => (
                    <span className={`font-mono font-bold ${row.original.type === 'PRESTASI' ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {row.original.points}
                    </span>
                ),
            },
        ],
        [],
    );

    const netPoints = (student.achievement_points ?? 65) - (student.violation_points ?? 5);

    return (
        <AppLayout
            title={student.name || 'Detail Siswa'}
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Direktori Siswa', href: '/civitas/siswa' },
                { label: student.name || 'Profil' },
            ]}
        >
            <PageHeader
                variant="detail"
                backHref="/civitas/siswa"
                backTooltip="Kembali ke Direktori Siswa"
                title={student.name || 'Profil Siswa'}
                description={`Profil 360° Siswa • NIS ${student.nis} • ${student.rombel} • Kampus ${student.campus}`}
            />

            {/* Hero Profile Card with Portrait Photo, Badges, & Actions */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="h-20 bg-[#044735] relative px-6 flex items-end justify-end pb-3">
                    <span className="text-[11px] font-mono text-emerald-100/90 bg-black/25 px-2.5 py-1 rounded-sm border border-white/15">
                        ID: {student.id} &bull; RFID: {student.rfid_uid}
                    </span>
                </div>

                <div className="px-5 pb-5 pt-0 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-10 relative z-10">
                        <div className="relative group w-24 h-24 rounded-sm border-4 border-white bg-slate-100 shadow-md overflow-hidden flex items-center justify-center shrink-0">
                            {photoPreview ? (
                                <img src={photoPreview} alt={student.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full bg-emerald-50 text-[#044735] flex flex-col items-center justify-center font-bold text-2xl">
                                    {initials}
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                title="Unggah / Ganti Foto Profil"
                                className="absolute inset-0 bg-slate-950/55 text-white opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-opacity cursor-pointer"
                            >
                                <Camera className="w-4 h-4" />
                                <span>Ubah Foto</span>
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoChange}
                                className="hidden"
                            />
                        </div>

                        <div className="space-y-1.5 pt-2 sm:pt-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-lg font-bold text-slate-900">{student.name}</h2>
                                <Badge tone="emerald" dot>{student.status || 'Aktif'}</Badge>
                                <Badge tone={student.campus === 'Putra' ? 'blue' : 'purple'}>
                                    Kampus {student.campus}
                                </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                <span className="font-semibold text-slate-800">{student.rombel}</span>
                                <span>&bull; {student.major || 'Rekayasa Perangkat Lunak (RPL)'}</span>
                                <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                                    <Mail className="w-3.5 h-3.5" /> {student.sso_account}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={IdCard}
                            onClick={() => toast.info(`Kartu RFID ${student.rfid_uid} aktif pada seluruh terminal gate.`)}
                        >
                            Cek Status RFID
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            leftIcon={Edit3}
                            onClick={() => setShowEditModal(true)}
                        >
                            Edit Biodata Siswa
                        </Button>
                    </div>
                </div>
            </div>

            {/* 4 KPI Summary StatCards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TINGKAT KEHADIRAN" value={student.attendance_rate ?? '98.4%'} subtitle={`${student.present_days ?? 118} Hari Hadir • ${student.late_days ?? 2} Telat`} color="emerald" icon={CheckCircle2} />
                <StatCard title="POIN PRESTASI (+)" value={`+${student.achievement_points ?? 65}`} unit="Poin" subtitle="Terverifikasi Waka Kesiswaan" color="blue" icon={Award} />
                <StatCard title="POIN PELANGGARAN (-)" value={`-${student.violation_points ?? 5}`} unit="Poin" subtitle={`Skor Bersih: ${netPoints >= 0 ? `+${netPoints}` : netPoints} Poin`} color="orange" icon={ShieldAlert} />
                <StatCard title="IDENTITAS & KARTU RFID" value={student.rfid_uid} subtitle="Mifare Classic 1K • Terhubung Gate" color="purple" icon={ShieldCheck} />
            </div>

            {/* Profile Section Tabs */}
            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-2 flex flex-wrap gap-1.5">
                {[
                    { id: 'biodata', label: 'Biodata & Keluarga / Wali' },
                    { id: 'attendance', label: 'Riwayat Tap & Presensi' },
                    { id: 'points', label: 'Catatan Prestasi & Pelanggaran' },
                    { id: 'rfid', label: 'Akademik, RFID & Akun SSO' },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer transition-colors ${
                            activeTab === tab.id
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab 1: Biodata & Wali */}
            {activeTab === 'biodata' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                    <div className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-3">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                            <User className="w-4 h-4 text-emerald-700" />
                            <h3 className="font-bold text-slate-900 text-sm">Identitas Pribadi Siswa</h3>
                        </div>
                        <div className="divide-y divide-slate-100">
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Lengkap</span><span className="font-semibold text-slate-900 text-right">{student.name}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">NIS / NISN</span><span className="font-mono font-semibold text-slate-800">{student.nis} / {student.nisn}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Jenis Kelamin</span><span className="font-semibold text-slate-800">{student.gender === 'P' ? 'Perempuan' : 'Laki-laki'}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Tempat, Tanggal Lahir</span><span className="font-semibold text-slate-800 text-right">{student.birth_place}, {student.birth_date}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Agama</span><span className="font-semibold text-slate-800">{student.religion || 'Islam'}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">No. Telepon / WA Siswa</span><span className="font-mono text-slate-800">{student.phone}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500 shrink-0">Alamat Lengkap</span><span className="text-slate-800 text-right">{student.address}</span></div>
                        </div>
                    </div>

                    <div className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-3">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                            <Phone className="w-4 h-4 text-emerald-700" />
                            <h3 className="font-bold text-slate-900 text-sm">Data Orang Tua / Wali &amp; Domisili</h3>
                        </div>
                        <div className="divide-y divide-slate-100">
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Nama Wali Utama</span><span className="font-semibold text-slate-900">{student.guardian_name}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Hubungan Keluarga</span><span className="font-semibold text-slate-800">{student.guardian_relation}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Pekerjaan Wali</span><span className="font-semibold text-slate-800">{student.guardian_job}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">WhatsApp Notifikasi Wali</span><span className="font-mono font-semibold text-emerald-700">{student.guardian_phone}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Status Tempat Tinggal</span><span className="font-semibold text-slate-800">{student.type}</span></div>
                            <div className="py-2 flex justify-between gap-4"><span className="text-slate-500">Keterangan Domisili</span><span className="text-slate-800 text-right">{student.dorm}</span></div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Tab 2: Attendance History */}
            {activeTab === 'attendance' ? (
                <DataTable
                    title="Riwayat Tap Gerbang RFID & Presensi Harian"
                    subtitle="Log waktu masuk & pulang yang tercatat langsung dari terminal RFID."
                    countLabel="Catatan"
                    data={attendanceHistory}
                    columns={attendanceColumns}
                    exportFilename={`presensi-${student.nis}.csv`}
                />
            ) : null}

            {/* Tab 3: Points History */}
            {activeTab === 'points' ? (
                <DataTable
                    title="Rekam Jejak Prestasi & Pelanggaran Siswa"
                    subtitle="Seluruh catatan poin apresiasi (+) dan kedisiplinan (-) yang mempengaruhi rapor sikap."
                    countLabel="Catatan"
                    data={pointLogs}
                    columns={pointColumns}
                    exportFilename={`poin-${student.nis}.csv`}
                />
            ) : null}

            {/* Tab 4: Academic, RFID & SSO */}
            {activeTab === 'rfid' ? (
                <div className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-emerald-700" /> Informasi Akademik &amp; Penempatan
                        </h3>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Kelas / Rombel</span><span className="font-semibold text-slate-800">{student.rombel}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Kompetensi Keahlian</span><span className="font-semibold text-slate-800">{student.major}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Wali Kelas</span><span className="font-semibold text-slate-800">{student.homeroom_teacher}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Tahun Masuk</span><span className="font-semibold text-slate-800">{student.entry_year}</span></div>
                    </div>
                    <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-emerald-700" /> Kredensial RFID &amp; Akun SSO
                        </h3>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">UID Kartu RFID</span><span className="font-mono font-bold text-emerald-700">{student.rfid_uid}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Akun SSO Portal</span><span className="font-mono text-slate-800">{student.sso_account}</span></div>
                        <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Status Sinkron Gate</span><Badge tone="emerald" dot>Terdaftar Aktif</Badge></div>
                    </div>
                </div>
            ) : null}

            {/* Edit Biodata Modal */}
            <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Biodata — ${student.name}`} maxWidth="max-w-lg">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        toast.success(`Biodata ${profileForm.name} berhasil diperbarui.`);
                        setShowEditModal(false);
                    }}
                    className="space-y-3.5"
                >
                    <Input label="Nama Lengkap" required value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input label="No. HP Siswa" value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} />
                        <Input label="WhatsApp Wali" value={profileForm.guardian_phone} onChange={(e) => setProfileForm((p) => ({ ...p, guardian_phone: e.target.value }))} />
                    </div>
                    <Input label="Nama Wali" value={profileForm.guardian_name} onChange={(e) => setProfileForm((p) => ({ ...p, guardian_name: e.target.value }))} />
                    <Input label="Alamat Rumah" value={profileForm.address} onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))} />
                    <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm">Simpan Perubahan</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
