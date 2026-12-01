import React from 'react';

export default function Switch({
    label = null,
    description = null,
    checked = false,
    onChange,
    disabled = false,
    className = '',
}) {
    return (
        <label className={`inline-flex items-center justify-between gap-3 select-none ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${className}`}>
            {(label || description) ? (
                <span className="text-xs leading-tight">
                    {label ? <span className="font-semibold text-slate-800 block">{label}</span> : null}
                    {description ? <span className="text-[11px] text-slate-500 block mt-0.5">{description}</span> : null}
                </span>
            ) : null}
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={() => !disabled && onChange?.(!checked)}
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 ${
                    checked ? 'bg-emerald-700' : 'bg-slate-200'
                }`}
            >
                <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                        checked ? 'translate-x-4' : 'translate-x-0'
                    }`}
                />
            </button>
        </label>
    );
}
