import React from 'react';

export default function Checkbox({
    label = null,
    description = null,
    checked = false,
    onChange,
    disabled = false,
    className = '',
    ...rest
}) {
    return (
        <label className={`inline-flex items-start gap-2 select-none ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${className}`}>
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                className="mt-0.5 h-4 w-4 rounded-sm border-slate-300 text-emerald-700 accent-emerald-700 focus:ring-emerald-600/30 cursor-pointer transition-colors"
                {...rest}
            />
            {(label || description) ? (
                <span className="text-xs leading-tight">
                    {label ? <span className="font-medium text-slate-700 block">{label}</span> : null}
                    {description ? <span className="text-[11px] text-slate-500 block mt-0.5">{description}</span> : null}
                </span>
            ) : null}
        </label>
    );
}
