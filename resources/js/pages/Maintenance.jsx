import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import { LogOut, RefreshCw, ShieldAlert, Wrench } from 'lucide-react';
import { Button } from '../components/ui';

export default function Maintenance({ message }) {
    const { props } = usePage();
    const institution = props.institution || {};
    const user = props.auth?.user || {};
    const logoutUrl = props.auth?.logout_url || '/auth/logout';
    const appName = institution.name || 'e-SMK MT Pro';

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex items-center justify-center p-4">
            <Head title={`Pemeliharaan Sistem — ${appName}`} />

            <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-sm border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 text-center space-y-5">
                <div className="mx-auto w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Wrench className="w-7 h-7" />
                </div>

                <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        MODE PEMELIHARAAN AKTIF
                    </span>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                        {appName} Sedang Dalam Pemeliharaan
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {message || 'Sistem sedang dalam proses pemeliharaan berkala. Hanya Administrator / SysAdmin yang dapat mengakses layanan sementara.'}
                    </p>
                </div>

                <div className="rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-left text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Akun Saat Ini</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{user.name || '-'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Role Aktif</span>
                        <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">{user.role || '-'}</span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        leftIcon={RefreshCw}
                        onClick={() => window.location.reload()}
                    >
                        Muat Ulang Halaman
                    </Button>
                    <a
                        href={logoutUrl}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-rose-600 dark:text-rose-400 transition-colors"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                        Keluar (Logout)
                    </a>
                </div>
            </div>
        </div>
    );
}
