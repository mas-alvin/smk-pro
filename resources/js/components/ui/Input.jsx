import React, { forwardRef } from 'react';
import { X } from 'lucide-react';

const Input = forwardRef(function Input(
    {
        label = null,
        hint = null,
        error = null,
        required = false,
        leftIcon: LeftIcon = null,
        rightIcon: RightIcon = null,
        clearable = false,
        onClear = null,
        size = 'md',
        className = '',
        containerClassName = '',
        value,
        onChange,
        type = 'text',
        ...rest
    },
    ref,
) {
    const heightClass = size === 'sm' ? 'h-8 text-xs' : size === 'lg' ? 'h-10 text-sm' : 'h-9 text-xs';
    const hasLeft = Boolean(LeftIcon);
    const showClear = clearable && Boolean(value) && typeof onClear === 'function';
    const hasRight = Boolean(RightIcon) || showClear;

    return (
        <div className={`space-y-1.5 ${containerClassName}`}>
            {label ? (
                <label className="block text-[11px] font-semibold text-slate-700">
                    {label}
                    {required ? <span className="text-rose-500 ml-0.5">*</span> : null}
                </label>
            ) : null}

            <div className="relative flex items-center">
                {hasLeft ? (
                    <LeftIcon className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none shrink-0" />
                ) : null}

                <input
                    ref={ref}
                    type={type}
                    value={value}
                    onChange={onChange}
                    className={[
                        'w-full rounded-sm border bg-white text-slate-800 placeholder:text-slate-400 transition-colors',
                        'focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-emerald-600',
                        'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
                        error ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15' : 'border-slate-200 hover:border-slate-300',
                        heightClass,
                        hasLeft ? 'pl-9' : 'pl-3',
                        hasRight ? 'pr-8' : 'pr-3',
                        className,
                    ].join(' ')}
                    {...rest}
                />

                {showClear ? (
                    <button
                        type="button"
                        onClick={onClear}
                        aria-label="Hapus input"
                        className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer transition-colors"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                ) : RightIcon ? (
                    <RightIcon className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none shrink-0" />
                ) : null}
            </div>

            {error ? (
                <p className="text-[11px] font-medium text-rose-600">{error}</p>
            ) : hint ? (
                <p className="text-[11px] text-slate-500">{hint}</p>
            ) : null}
        </div>
    );
});

export default Input;
