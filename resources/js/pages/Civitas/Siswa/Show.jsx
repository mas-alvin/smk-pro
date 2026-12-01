import React from 'react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';

export default function CivitasSiswaShow({ student = {} }) {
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
                description={`NIS ${student.nis} • ${student.rombel} • Kampus ${student.campus}`}
            />

            <div className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                    <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">NIS / NISN</span><span className="font-mono font-semibold text-slate-800">{student.nis} / {student.nisn}</span></div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Kelas / Rombel</span><span className="font-semibold text-slate-800">{student.rombel}</span></div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Kampus</span><span className="font-semibold text-slate-800">{student.campus}</span></div>
                </div>
                <div className="space-y-2">
                    <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Domisili / Asrama</span><span className="font-semibold text-slate-800">{student.dorm}</span></div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">UID Kartu RFID</span><span className="font-mono font-semibold text-emerald-700">{student.rfid_uid}</span></div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Akun SSO</span><span className="font-mono text-slate-700">{student.sso_account}</span></div>
                </div>
            </div>
        </AppLayout>
    );
}
