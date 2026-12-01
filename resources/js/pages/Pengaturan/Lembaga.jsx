import React from 'react';
import { useSelector } from 'react-redux';
import { Building2, School } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';

export default function PengaturanLembaga() {
    const { campuses, units } = useSelector((state) => state.settings);
    return (
        <AppLayout title="Lembaga & Unit" breadcrumb={[{ label: 'Lembaga & Satelit', href: '/pengaturan/lembaga' }, { label: 'Lembaga & Unit' }]}>
            <PageHeader variant="list" title="Lembaga & Unit Kerja" description="Profil lembaga, lokasi kampus terpisah (Putra & Putri), serta unit pendidikan aktif." />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="KAMPUS AKTIF" value={campuses.length} unit="Kampus" subtitle="Kampus Putra & Kampus Putri" color="blue" icon={Building2} />
                <StatCard title="UNIT PENDIDIKAN" value={units.length} unit="Unit" subtitle="SMK & Pondok Pesantren" color="emerald" icon={School} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {campuses.map((c) => (
                    <div key={c.code} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">{c.code}</span>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">{c.status}</span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm">{c.name}</h3>
                        <p className="text-slate-500">{c.address}</p>
                        <p className="text-slate-600"><strong>Pimpinan:</strong> {c.leader} &bull; <strong>Siswa:</strong> {c.students}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {units.map((u) => (
                    <div key={u.code} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-2 text-xs">
                        <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700">{u.code} &bull; NPSN {u.npsn}</span>
                        <h3 className="font-bold text-slate-900 text-sm">{u.name}</h3>
                        <p className="text-slate-500">{u.level}</p>
                        <p className="text-slate-600"><strong>Kepala Unit:</strong> {u.principal}</p>
                    </div>
                ))}
            </div>
        </AppLayout>
    );
}
