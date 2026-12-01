import React from 'react';
import { useSelector } from 'react-redux';
import { MapPin, UserCheck } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';

export default function CivitasGuruPenugasan() {
    const { stats, teacherAssignments: assignments } = useSelector((state) => state.civitas);
    return (
        <AppLayout
            title="Penugasan Kampus"
            breadcrumb={[
                { label: 'Manajemen Guru', href: '/civitas/guru' },
                { label: 'Penugasan Kampus' },
            ]}
        >
            <PageHeader variant="list" title="Penugasan Kampus Multi-Lokasi" description="Jadwal transit dan tap gerbang terpisah bagi guru yang bertugas di lebih dari satu kampus." />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="GURU LINTAS KAMPUS" value={stats.guru_lintas_kampus ?? 6} unit="Guru" subtitle="Penugasan pagi & siang berbeda lokasi" color="blue" icon={MapPin} />
                <StatCard title="TOTAL GURU AKTIF" value={stats.total_guru ?? 48} unit="Guru" subtitle="Evaluasi tap per lokasi" color="emerald" icon={UserCheck} />
            </div>

            <div className="grid grid-cols-1 gap-4">
                {assignments.map((item) => (
                    <div key={item.teacher} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                            <h3 className="font-bold text-slate-900 text-sm">{item.teacher}</h3>
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[11px]">Homebase: {item.homebase}</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="p-3 rounded bg-slate-50 border border-slate-200/80">
                                <p className="font-bold text-emerald-700">{item.morning_slot.campus} ({item.morning_slot.time})</p>
                                <p className="font-semibold text-slate-800 mt-1">{item.morning_slot.subject}</p>
                                <p className="text-slate-500 mt-0.5">{item.morning_slot.room}</p>
                            </div>
                            <div className="p-3 rounded bg-slate-50 border border-slate-200/80">
                                <p className="font-bold text-purple-700">{item.afternoon_slot.campus} ({item.afternoon_slot.time})</p>
                                <p className="font-semibold text-slate-800 mt-1">{item.afternoon_slot.subject}</p>
                                <p className="text-slate-500 mt-0.5">{item.afternoon_slot.room}</p>
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-500">{item.notes}</p>
                    </div>
                ))}
            </div>
        </AppLayout>
    );
}
