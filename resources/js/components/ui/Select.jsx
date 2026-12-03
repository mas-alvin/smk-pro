import React from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({
    label = null,
    inlinePrefix = null,
    hint = null,
    error = null,
    required = false,
    options = [],
    placeholder = null,
    leftIcon: LeftIcon = null,
    size = 'md',
    value,
    onChange,
    className = '',
    containerClassName = '',
    children,
    ...rest
}) {
    const heightClass = size === 'sm' ? 'h-8 text-xs' : size === 'lg' ? 'h-10 text-sm' : 'h-9 text-xs';

    if (inlinePrefix) {
        const cleanPrefix = String(inlinePrefix).replace(/:\s*$/, '');
        return (
            <div className={`inline-flex items-center gap-1.5 ${containerClassName}`}>
                <span className="text-[11px] font-semibold text-slate-600 whitespace-nowrap shrink-0">
                    {cleanPrefix}
                </span>
                <div className={`relative inline-flex items-center rounded-sm border border-slate-200 bg-white ${size === 'sm' ? 'h-8' : 'h-9'} hover:border-slate-300 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15 transition-colors`}>
                    {LeftIcon ? <LeftIcon className="w-3.5 h-3.5 text-slate-400 ml-2.5 shrink-0" /> : null}
                    <select
                        value={value}
                        onChange={onChange}
                        className={`appearance-none bg-transparent h-full ${LeftIcon ? 'pl-1.5' : 'pl-2.5'} pr-7 text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer ${className}`}
                        {...rest}
                    >
                        {placeholder ? <option value="">{placeholder}</option> : null}
                        {options.length > 0
                            ? options.map((opt) => (
                                <option key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
                                    {opt.label}
                                </option>
                            ))
                            : children}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2" />
                </div>
            </div>
        );
    }

    return (
        <div className={`space-y-1.5 ${containerClassName}`}>
            {label ? (
                <label className="block text-[11px] font-semibold text-slate-700">
                    {label}
                    {required ? <span className="text-rose-500 ml-0.5">*</span> : null}
                </label>
            ) : null}

            <div className="relative flex items-center">
                {LeftIcon ? <LeftIcon className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none shrink-0" /> : null}
                <select
                    value={value}
                    onChange={onChange}
                    className={[
                        'w-full appearance-none rounded-sm border bg-white text-slate-800 font-medium transition-colors cursor-pointer',
                        'focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-emerald-600',
                        'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
                        error ? 'border-rose-300' : 'border-slate-200 hover:border-slate-300',
                        heightClass,
                        LeftIcon ? 'pl-9' : 'pl-3',
                        'pr-8',
                        className,
                    ].join(' ')}
                    {...rest}
                >
                    {placeholder ? <option value="">{placeholder}</option> : null}
                    {options.length > 0
                        ? options.map((opt) => (
                            <option key={String(opt.value)} value={opt.value} disabled={opt.disabled}>
                                {opt.label}
                            </option>
                        ))
                        : children}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5" />
            </div>

            {error ? (
                <p className="text-[11px] font-medium text-rose-600">{error}</p>
            ) : hint ? (
                <p className="text-[11px] text-slate-500">{hint}</p>
            ) : null}
        </div>
    );
}
