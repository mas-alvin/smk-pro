import React, { useRef, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    BadgeCheck,
    Briefcase,
    Camera,
    ExternalLink,
    KeyRound,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
    Trash2,
    User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import ImageCropModal from '../../components/common/ImageCropModal';
import { Badge, Button, Input, Select, Tabs, Textarea } from '../../components/ui';
import { useActionLock, validateImageFile } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function ProfilIndex({ profile: initialProfile }) {
    const { props } = usePage();
    const sharedUser = props.auth?.user || {};
    const { isLocked, runLocked } = useActionLock();

    const [profile, setProfile] = useState(initialProfile || sharedUser);
    const biodata = profile?.person_biodata || null;

    const [activeTab, setActiveTab] = useState('profile');
    const [name, setName] = useState(initialProfile?.name || sharedUser?.name || '');
    const [email, setEmail] = useState(initialProfile?.email || sharedUser?.email || '');
    const [phone, setPhone] = useState(initialProfile?.phone || sharedUser?.phone || '');
    const [bio, setBio] = useState(initialProfile?.bio || sharedUser?.bio || '');

    // Biodata civitas (bila akun tertaut ke data Guru / Tendik)
    const [gender, setGender] = useState(initialProfile?.person_biodata?.gender || 'L');
    const [birthPlace, setBirthPlace] = useState(initialProfile?.person_biodata?.birth_place || '');
    const [birthDate, setBirthDate] = useState(initialProfile?.person_biodata?.birth_date || '');
    const [education, setEducation] = useState(initialProfile?.person_biodata?.education || '');
    const [address, setAddress] = useState(initialProfile?.person_biodata?.address || '');

    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(initialProfile?.avatar_url || sharedUser?.avatar_url || '');
    const [removeAvatar, setRemoveAvatar] = useState(false);

    // State Crop Modal
    const [cropOpen, setCropOpen] = useState(false);
    const [cropSrc, setCropSrc] = useState('');

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const fileInputRef = useRef(null);

    const handleAvatarSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const validation = validateImageFile(file);
        if (!validation.valid) {
            toast.error(validation.error);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            setCropSrc(String(reader.result || ''));
            setCropOpen(true);
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const handleCropConfirm = (croppedFile, previewUrl) => {
        setAvatarFile(croppedFile);
        setAvatarPreview(previewUrl);
        setRemoveAvatar(false);
        setCropOpen(false);
    };

    const handleRemoveAvatar = () => {
        setAvatarFile(null);
        setAvatarPreview('');
        setRemoveAvatar(true);
    };

    const handleSaveProfile = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const fd = new FormData();
            fd.append('name', name);
            fd.append('email', email);
            fd.append('phone', phone || '');
            fd.append('bio', bio || '');
            if (biodata) {
                fd.append('gender', gender || 'L');
                fd.append('birth_place', birthPlace || '');
                fd.append('birth_date', birthDate || '');
                fd.append('education', education || '');
                fd.append('address', address || '');
            }
            if (removeAvatar) {
                fd.append('remove_avatar', '1');
            }
            if (avatarFile) {
                fd.append('avatar', avatarFile);
            }

            const res = await fetch('/profil', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: fd,
            });
            const json = await res.json();
            if (!res.ok) {
                const firstErr = Object.values(json.errors || {})[0]?.[0];
                toast.error(firstErr || json.message || 'Gagal memperbarui profil.');
                return;
            }
            setProfile(json.data);
            setAvatarFile(null);
            setRemoveAvatar(false);
            setAvatarPreview(json.data.avatar_url || '');
            toast.success(json.message || 'Profil akun diperbarui.');
            router.reload({ only: ['auth', 'profile'] });
        });
    };

    const handleSavePassword = (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            toast.error('Konfirmasi password baru tidak cocok.');
            return;
        }
        runLocked(async () => {
            const res = await fetch('/profil/password', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    current_password: currentPassword || null,
                    password: newPassword,
                    password_confirmation: confirmPassword,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                const firstErr = Object.values(json.errors || {})[0]?.[0];
                toast.error(firstErr || json.message || 'Gagal memperbarui password.');
                return;
            }
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            toast.success(json.message || 'Password berhasil diperbarui.');
        });
    };

    const permissions = profile?.permissions || [];

    const tabItems = [
        { id: 'profile', label: 'Informasi Akun & Profil' },
        ...(biodata ? [{ id: 'biodata', label: 'Biodata Civitas' }] : []),
        { id: 'password', label: 'Keamanan & Password' },
    ];

    return (
        <AppLayout title="Profil Akun Saya" breadcrumb={[{ label: 'Profil Akun' }]}>
            <PageHeader
                variant="list"
                icon={User}
                title="Profil Akun Saya"
                description="Kelola identitas akun, foto profil (dengan pemotongan gambar), biodata civitas, dan keamanan kata sandi."
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <aside className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
                    <div className="p-6 text-center border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                        <div className="relative inline-block">
                            <div className="w-[108px] h-[144px] rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden mx-auto border-4 border-white dark:border-slate-800 shadow-sm">
                                <img
                                    src={avatarPreview || '/images/default-avatar.svg'}
                                    alt={profile.name}
                                    onError={(e) => {
                                        e.currentTarget.src = '/images/default-avatar.svg';
                                    }}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <button
                                type="button"
                                title="Upload & Crop Foto Profil"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                            >
                                <Camera className="w-3.5 h-3.5" />
                            </button>
                            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarSelect} className="hidden" />
                        </div>

                        <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">{profile.name}</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{profile.email}</p>

                        <div className="mt-3 flex items-center justify-center gap-1.5 flex-wrap">
                            <Badge tone="emerald" dot>{profile.role || 'Administrator Pusat'}</Badge>
                            <Badge tone="blue">{profile.unit_scope || 'Semua Unit'}</Badge>
                            {profile.sso_connected && <Badge tone="purple">SSO Aktif</Badge>}
                        </div>

                        {(avatarPreview || profile.avatar_url) ? (
                            <div className="mt-3">
                                <button
                                    type="button"
                                    onClick={handleRemoveAvatar}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Gunakan Gambar Default</span>
                                </button>
                            </div>
                        ) : null}
                    </div>

                    <div className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                            <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5" />
                                Email Akun
                            </span>
                            <span className="font-mono text-slate-800 dark:text-slate-200 truncate max-w-[170px]">{profile.email}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                            <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5" />
                                No. HP / WA
                            </span>
                            <span className="font-mono text-slate-800 dark:text-slate-200">{profile.phone || '-'}</span>
                        </div>

                        {biodata && (
                            <>
                                <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                                    <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                                        <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                                        NIP / NIK
                                    </span>
                                    <span className="font-mono text-slate-800 dark:text-slate-200">{biodata.identity_number}</span>
                                </div>
                                <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                                    <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                                        <Briefcase className="w-3.5 h-3.5 text-sky-600" />
                                        Jabatan / Mapel
                                    </span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200 text-right truncate max-w-[165px]">
                                        {biodata.division_or_subject}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                                    <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-amber-600" />
                                        Unit &amp; RFID
                                    </span>
                                    <span className="font-mono text-slate-800 dark:text-slate-200">
                                        {biodata.unit_placement} &bull; {biodata.rfid_uid}
                                    </span>
                                </div>
                            </>
                        )}

                        <div className="py-1">
                            <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 mb-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                                Hak Akses Role ({permissions.length})
                            </span>
                            <div className="flex flex-wrap gap-1 max-h-36 overflow-y-auto">
                                {permissions.length > 0 ? (
                                    permissions.map((perm) => (
                                        <span key={perm} className="rounded-sm bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:text-slate-300">
                                            {perm}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-[11px] text-slate-400">Mengikuti role bawaan sistem.</span>
                                )}
                            </div>
                        </div>

                        {profile.sso_profile_url && (
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                                <a
                                    href={profile.sso_profile_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                >
                                    <span>Kelola Portal Akun SSO Pusat</span>
                                    <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>
                        )}
                    </div>
                </aside>

                <div className="lg:col-span-8">
                    <Tabs
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        bodyClassName="p-5"
                        tabs={tabItems}
                    >
                        {activeTab === 'profile' && (
                            <form onSubmit={handleSaveProfile} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <Input
                                        label="Nama Lengkap"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Super Admin"
                                    />
                                    <Input
                                        label="Email Akun"
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="admin@smkpro.sch.id"
                                    />
                                </div>

                                <Input
                                    label="Nomor Telepon / WhatsApp"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="0812xxxxxxxx"
                                />

                                <Textarea
                                    label="Catatan / Bio Singkat"
                                    rows={3}
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    placeholder="Administrator pusat unit SMK Putra & Putri..."
                                />

                                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {biodata
                                            ? 'Perubahan nama, nomor HP, dan foto juga otomatis disinkronkan ke data civitas Anda.'
                                            : 'Perubahan diterapkan pada akun login SMK Pro.'}
                                    </span>
                                    <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                        Simpan Perubahan Profil
                                    </Button>
                                </div>
                            </form>
                        )}

                        {activeTab === 'biodata' && biodata && (
                            <form onSubmit={handleSaveProfile} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                    <Input label="NIP / NIK" value={biodata.identity_number} disabled />
                                    <Input label="Unit Penempatan" value={biodata.unit_placement} disabled />
                                    <Input label="Status Kepegawaian" value={biodata.employment_status} disabled />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <Select
                                        label="Jenis Kelamin"
                                        value={gender}
                                        onChange={(e) => setGender(e.target.value)}
                                        options={[
                                            { value: 'L', label: 'Laki-laki' },
                                            { value: 'P', label: 'Perempuan' },
                                        ]}
                                    />
                                    <Input
                                        label="Pendidikan Terakhir"
                                        value={education}
                                        onChange={(e) => setEducation(e.target.value)}
                                        placeholder="S1 Pendidikan Informatika"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <Input
                                        label="Tempat Lahir"
                                        value={birthPlace}
                                        onChange={(e) => setBirthPlace(e.target.value)}
                                        placeholder="Pamekasan"
                                    />
                                    <Input
                                        label="Tanggal Lahir"
                                        type="date"
                                        value={birthDate}
                                        onChange={(e) => setBirthDate(e.target.value)}
                                    />
                                </div>

                                <Textarea
                                    label="Alamat Domisili"
                                    rows={3}
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="Alamat lengkap sesuai KTP / domisili..."
                                />

                                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                                    <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                        Simpan Biodata Civitas
                                    </Button>
                                </div>
                            </form>
                        )}

                        {activeTab === 'password' && (
                            <form onSubmit={handleSavePassword} className="space-y-4">
                                {profile.sso_connected && (
                                    <div className="rounded-sm border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 px-3.5 py-2.5 text-xs text-sky-900 dark:text-sky-200">
                                        Anda login melalui <strong>SSO Pusat</strong>. Password di bawah adalah password lokal cadangan di SMK Pro; untuk mengubah password utama SSO silakan melalui Portal Akun SSO Pusat.
                                    </div>
                                )}

                                <Input
                                    label={profile.sso_connected ? 'Password Saat Ini (Opsional untuk sesi SSO)' : 'Password Saat Ini'}
                                    type="password"
                                    required={!profile.sso_connected}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="Masukkan password saat ini"
                                />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <Input
                                        label="Password Baru"
                                        type="password"
                                        required
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="Minimal 8 karakter"
                                    />
                                    <Input
                                        label="Konfirmasi Password Baru"
                                        type="password"
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Ulangi password baru"
                                    />
                                </div>
                                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                                    <Button type="submit" variant="primary" size="sm" leftIcon={KeyRound} loading={isLocked}>
                                        Perbarui Password
                                    </Button>
                                </div>
                            </form>
                        )}
                    </Tabs>
                </div>
            </div>

            <ImageCropModal
                open={cropOpen}
                imageSrc={cropSrc}
                defaultAspect="1:1"
                onClose={() => setCropOpen(false)}
                onConfirm={handleCropConfirm}
                title="Crop Foto Profil Akun"
                subtitle="Atur posisi dan zoom foto profil sebelum disimpan."
            />
        </AppLayout>
    );
}
