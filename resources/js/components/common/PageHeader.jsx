import React from 'react';
import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { usePageBreadcrumb } from './BreadcrumbContext';

export default function PageHeader({
    title,
    description = null,
    variant = 'list',
    eyebrow = null,
    breadcrumb = null,
    actions = null,
}) {
    const contextBreadcrumb = usePageBreadcrumb();
    const rawBreadcrumb = Array.isArray(breadcrumb) ? breadcrumb : contextBreadcrumb;
    const visibleBreadcrumb = (rawBreadcrumb || [])
        .map((c) => (typeof c === 'string' ? { label: c } : c))
        .filter((c) => c?.label && c.label !== 'Beranda');

    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="min-w-0 space-y-1">
                    {visibleBreadcrumb.length > 0 ? (
                        <nav aria-label="Breadcrumb" className="flex items-center text-xs leading-5 text-slate-500 min-w-0">
                            <ol className="flex flex-wrap items-center gap-1.5 min-w-0">
                                {visibleBreadcrumb.map((crumb, idx) => {
                                    const isLast = idx === visibleBreadcrumb.length - 1;
                                    return (
                                        <React.Fragment key={`${crumb.label}-${idx}`}>
                                            {idx > 0 ? (
                                                <li className="inline-flex items-center text-slate-300 shrink-0" aria-hidden="true">
                                                    <ChevronRight className="w-3.5 h-3.5" />
                                                </li>
                                            ) : null}
                                            <li className="inline-flex items-center gap-1 min-w-0">
                                                {isLast ? (
                                                    <span className="font-semibold text-slate-700 truncate" aria-current="page">
                                                        {crumb.label}
                                                    </span>
                                                ) : crumb.href ? (
                                                    <Link href={crumb.href} className="hover:text-emerald-700 transition-colors truncate">
                                                        {crumb.label}
                                                    </Link>
                                                ) : (
                                                    <span className="text-slate-500 truncate">{crumb.label}</span>
                                                )}
                                            </li>
                                        </React.Fragment>
                                    );
                                })}
                            </ol>
                        </nav>
                    ) : null}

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

                {actions ? (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {actions}
                    </div>
                ) : null}
            </div>
        </div>
    );
}
