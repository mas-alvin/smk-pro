import React, { useRef, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { Camera, KeyRound, Mail, Phone, ShieldCheck, Trash2, User } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import { Badge, Button, Input, Tabs, Textarea } from '../../components/ui';
import { useActionLock, validateImageFile } from '../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function ProfilIndex({ profile: initialProfile }) {
    const { props } = usePage();
    const sharedUser = props.auth?.user || {};
    const { isLocked, runLocked } = useActionLock();

    const [profile, setProfile] = useState(initialProfile || sharedUser);
    const [activeTab, setActiveTab] = useState('profile');
    const [name, setName] = useState(initialProfile?.name || sharedUser?.name || '');
    const [email, setEmail] = useState(initialProfile?.email || sharedUser?.email || '');
    const [phone, setPhone] = useState(initialProfile?.phone || sharedUser?.phone || '');
    const [bio, setBio] = useState(initialProfile?.bio || sharedUser?.bio || '');
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(initialProfile?.avatar_url || sharedUser?.avatar_url || '');
    const [removeAvatar, setRemoveAvatar] = useState(false);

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
        setAvatarFile(file);
        setRemoveAvatar(false);
        const reader = new FileReader();
        reader.onload = () => setAvatarPreview(String(reader.result || ''));
        reader.readAsDataURL(file);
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

    return (
        <AppLayout title="Profil Akun Saya" breadcrumb={[{ label: 'Profil Akun' }]}>
            <PageHeader
                variant="list"
                icon={User}
                title="Profil Akun Saya"
                description="Kelola informasi identitas akun login, foto profil default/kustom, dan keamanan kata sandi."
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <aside className="lg:col-span-4 bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
                    <div className="p-6 text-center border-b border-slate-100 bg-slate-50/60">
                        <div className="relative inline-block">
                            <div className="w-24 h-24 rounded-full bg-slate-100 overflow-hidden mx-auto border-4 border-white shadow-sm">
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
                                title="Upload Foto Profil"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center shadow-sm hover:bg-slate-50 cursor-pointer"
                            >
                                <Camera className="w-3.5 h-3.5" />
                            </button>
                            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarSelect} className="hidden" />
                        </div>

                        <h2 className="mt-3 text-base font-bold text-slate-900">{profile.name}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">{profile.email}</p>

                        <div className="mt-3 flex items-center justify-center gap-1.5 flex-wrap">
                            <Badge tone="emerald" dot>{profile.role || 'Administrator Pusat'}</Badge>
                            <Badge tone="blue">{profile.unit_scope || 'Semua Unit'}</Badge>
                        </div>

                        {(avatarPreview || profile.avatar_url) ? (
                            <div className="mt-3">
                                <button
                                    type="button"
                                    onClick={handleRemoveAvatar}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                                >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Gunakan Gambar Default</span>
                                </button>
                            </div>
                        ) : null}
                    </div>

                    <div className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100">
                            <span className="text-slate-500 inline-flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5" />
                                Email Akun
                            </span>
                            <span className="font-mono text-slate-800 truncate max-w-[170px]">{profile.email}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-100">
                            <span className="text-slate-500 inline-flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5" />
                                No. HP / WA
                            </span>
                            <span className="font-mono text-slate-800">{profile.phone || '-'}</span>
                        </div>
                        <div className="py-1">
                            <span className="text-slate-500 inline-flex items-center gap-1.5 mb-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                                Hak Akses Role ({permissions.length})
                            </span>
                            <div className="flex flex-wrap gap-1 max-h-36 overflow-y-auto">
                                {permissions.length > 0 ? (
                                    permissions.map((perm) => (
                                        <span key={perm} className="rounded-sm bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                                            {perm}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-[11px] text-slate-400">Mengikuti role bawaan sistem.</span>
                                )}
                            </div>
                        </div>
                    </div>
                </aside>

                <div className="lg:col-span-8">
                    <Tabs
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        bodyClassName="p-5"
                        tabs={[
                            { id: 'profile', label: 'Informasi Profil' },
                            { id: 'password', label: 'Keamanan & Password' },
                        ]}
                    >
                        {activeTab === 'profile' ? (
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

                                <div className="pt-3 border-t border-slate-100 flex justify-end">
                                    <Button type="submit" variant="primary" size="sm" loading={isLocked}>
                                        Simpan Perubahan Profil
                                    </Button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleSavePassword} className="space-y-4">
                                <Input
                                    label="Password Saat Ini (Opsional jika tidak berubah)"
                                    type="password"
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
                                <div className="pt-3 border-t border-slate-100 flex justify-end">
                                    <Button type="submit" variant="primary" size="sm" leftIcon={KeyRound} loading={isLocked}>
                                        Perbarui Password
                                    </Button>
                                </div>
                            </form>
                        )}
                    </Tabs>
                </div>
            </div>
        </AppLayout>
    );
}
