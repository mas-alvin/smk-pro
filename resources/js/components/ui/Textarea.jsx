import React from 'react';

export default function Textarea({
    label = null,
    hint = null,
    error = null,
    required = false,
    rows = 3,
    className = '',
    containerClassName = '',
    ...rest
}) {
    return (
        <div className={`space-y-1.5 ${containerClassName}`}>
            {label ? (
                <label className="block text-[11px] font-semibold text-slate-700">
                    {label}
                    {required ? <span className="text-rose-500 ml-0.5">*</span> : null}
                </label>
            ) : null}
            <textarea
                rows={rows}
                className={[
                    'w-full rounded-sm border bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 transition-colors',
                    'focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-emerald-600',
                    'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
                    error ? 'border-rose-300' : 'border-slate-200 hover:border-slate-300',
                    className,
                ].join(' ')}
                {...rest}
            />
            {error ? (
                <p className="text-[11px] font-medium text-rose-600">{error}</p>
            ) : hint ? (
                <p className="text-[11px] text-slate-500">{hint}</p>
            ) : null}
        </div>
    );
}
