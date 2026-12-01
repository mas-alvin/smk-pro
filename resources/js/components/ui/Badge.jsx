import React from 'react';

const TONES = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DOT_TONES = {
    emerald: 'bg-emerald-500',
    blue: 'bg-blue-500',
    purple: 'bg-purple-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    slate: 'bg-slate-400',
};

export default function Badge({
    children,
    tone = 'emerald',
    dot = false,
    className = '',
}) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold border whitespace-nowrap ${
                TONES[tone] || TONES.slate
            } ${className}`}
        >
            {dot ? <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_TONES[tone] || DOT_TONES.slate}`} /> : null}
            {children}
        </span>
    );
}
