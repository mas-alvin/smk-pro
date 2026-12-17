import React from 'react';
import { Link } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
    primary: 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white border border-transparent shadow-2xs focus-visible:ring-emerald-500/40',
    secondary: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 shadow-2xs focus-visible:ring-slate-400/30',
    outline: 'bg-transparent hover:bg-emerald-50 text-emerald-700 border border-emerald-200 dark:hover:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80 focus-visible:ring-emerald-500/30',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 border border-transparent focus-visible:ring-slate-400/30',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white border border-transparent shadow-2xs focus-visible:ring-rose-500/40',
    warning: 'bg-amber-600 hover:bg-amber-700 text-white border border-transparent shadow-2xs focus-visible:ring-amber-500/40',
    dark: 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white border border-transparent shadow-2xs focus-visible:ring-slate-500/40',
    'soft-emerald': 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 dark:text-emerald-300 dark:border-emerald-800/80 focus-visible:ring-emerald-500/30',
    'soft-blue': 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:hover:bg-blue-900/70 dark:text-blue-300 dark:border-blue-800/80 focus-visible:ring-blue-500/30',
    'soft-rose': 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 dark:text-rose-300 dark:border-rose-800/80 focus-visible:ring-rose-500/30',
};

const SIZE_CLASSES = {
    xs: 'h-7 px-2.5 text-[11px] gap-1 rounded-sm',
    sm: 'h-8 px-3 text-xs gap-1.5 rounded-sm',
    md: 'h-9 px-3.5 text-xs gap-2 rounded-sm',
    lg: 'h-10 px-4 text-sm gap-2 rounded-sm',
    icon: 'h-8 w-8 p-0 rounded-sm justify-center',
};

export default function Button({
    children,
    variant = 'primary',
    size = 'md',
    type = 'button',
    href = null,
    leftIcon: LeftIcon = null,
    rightIcon: RightIcon = null,
    loading = false,
    disabled = false,
    fullWidth = false,
    className = '',
    onClick,
    ...rest
}) {
    const isDisabled = disabled || loading;
    const baseClasses = [
        'inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 cursor-pointer select-none',
        'disabled:opacity-55 disabled:pointer-events-none',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? 'w-full' : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    const iconSize = size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4';

    const content = (
        <>
            {loading ? (
                <Loader2 className={`${iconSize} animate-spin shrink-0`} />
            ) : LeftIcon ? (
                <LeftIcon className={`${iconSize} shrink-0`} />
            ) : null}
            {children ? <span>{children}</span> : null}
            {!loading && RightIcon ? <RightIcon className={`${iconSize} shrink-0`} /> : null}
        </>
    );

    if (href && !isDisabled) {
        return (
            <Link href={href} className={baseClasses} {...rest}>
                {content}
            </Link>
        );
    }

    return (
        <button
            type={type}
            disabled={isDisabled}
            onClick={onClick}
            className={baseClasses}
            {...rest}
        >
            {content}
        </button>
    );
}
