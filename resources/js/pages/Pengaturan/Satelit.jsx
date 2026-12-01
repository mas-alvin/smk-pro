import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Cloud, ShieldCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';

export default function PengaturanSatelit() {
    const applications = useSelector((state) => state.settings.satelliteApps);
    const columns = useMemo(
        () => [
            { header: 'Nama Aplikasi / Modul', accessorKey: 'name', cell: ({ row }) => <div><div className="font-semibold text-slate-900">{row.original.name}</div><div className="text-[11px] font-mono text-slate-400">{row.original.client_id}</div></div> },
            { header: 'Endpoint / Redirect URI', accessorKey: 'redirect_uri', cell: ({ getValue }) => <span className="font-mono text-[11px]">{getValue()}</span> },
            { header: 'Scope OAuth 2.0', accessorKey: 'scope', cell: ({ getValue }) => <span className="font-mono text-[11px] text-emerald-700">{getValue()}</span> },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{getValue()}</span> },
        ],
        [],
    );

    return (
        <AppLayout title="Aplikasi Satelit" breadcrumb={[{ label: 'Lembaga & Satelit', href: '/pengaturan/lembaga' }, { label: 'Aplikasi Satelit' }]}>
            <PageHeader variant="list" title="Aplikasi Satelit & OAuth 2.0" description="Integrasi portal eksternal seperti Portal Wali Mobile dan CBT Exam Center yang terhubung dengan sistem terpadu." />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard title="CLIENT OAUTH 2.0 AKTIF" value={applications.length} unit="Client" subtitle="Single Sign-On Data Center" color="blue" icon={Cloud} />
                <StatCard title="OTORISASI AMAN" value="OAuth 2.0" subtitle="Token scope per modul aktif" color="emerald" icon={ShieldCheck} />
            </div>

            <DataTable title="Daftar Client & Integrasi SSO" subtitle="Endpoint layanan yang terotorisasi." searchPlaceholder="Cari aplikasi, scope..." data={applications} columns={columns} exportFilename="aplikasi-satelit-sso.csv" />
        </AppLayout>
    );
}
