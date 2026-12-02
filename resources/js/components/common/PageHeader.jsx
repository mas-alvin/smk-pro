import React from 'react';
import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

export default function PageHeader({
    title,
    description = null,
    variant = 'list',
    eyebrow = null,
    icon: Icon = null,
    backHref = null,
    backTooltip = 'Kembali ke daftar',
    actions = null,
}) {
    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="min-w-0 flex items-start gap-3">
                    {variant === 'detail' && backHref ? (
                        <Link
                            href={backHref}
                            title={backTooltip}
                            aria-label={backTooltip}
                            className="w-9 h-9 rounded-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 flex items-center justify-center shrink-0 transition-colors mt-0.5"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </Link>
                    ) : Icon ? (
                        <div className="w-9 h-9 rounded-sm bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                            <Icon className="w-4.5 h-4.5" />
                        </div>
                    ) : null}

                    <div className="min-w-0 space-y-0.5">
                        {variant === 'hub' && eyebrow ? (
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                {eyebrow}
                            </p>
                        ) : null}

                        <h1 className="text-xl sm:text-2xl leading-7 sm:leading-8 font-bold text-slate-900 tracking-tight truncate">
                            {title}
                        </h1>

                        {description ? (
                            <p className="text-xs sm:text-sm leading-5 text-slate-500 line-clamp-2 max-w-3xl">
                                {description}
                            </p>
                        ) : null}
                    </div>
                </div>

                {actions ? (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {actions}
                    </div>
                ) : null}
            </div>
        </div>
    );
}
