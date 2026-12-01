import React from 'react';

const COLOR_MAP = {
    blue: {
        accentBg: 'bg-blue-500',
        iconBg: 'bg-blue-50 text-blue-600',
        subtitleColor: 'text-blue-600',
    },
    emerald: {
        accentBg: 'bg-emerald-500',
        iconBg: 'bg-emerald-50 text-emerald-600',
        subtitleColor: 'text-emerald-600',
    },
    purple: {
        accentBg: 'bg-purple-500',
        iconBg: 'bg-purple-50 text-purple-600',
        subtitleColor: 'text-purple-600',
    },
    orange: {
        accentBg: 'bg-orange-500',
        iconBg: 'bg-orange-50 text-orange-600',
        subtitleColor: 'text-orange-600',
    },
    rose: {
        accentBg: 'bg-rose-500',
        iconBg: 'bg-rose-50 text-rose-600',
        subtitleColor: 'text-rose-600',
    },
    slate: {
        accentBg: 'bg-slate-400',
        iconBg: 'bg-slate-100 text-slate-600',
        subtitleColor: 'text-slate-500',
    },
};

export default function StatCard({
    title,
    value,
    unit = '',
    subtitle = '',
    color = 'blue',
    icon: Icon,
    className = '',
}) {
    const palette = COLOR_MAP[color] || COLOR_MAP.slate;

    return (
        <div
            className={`bg-white rounded-sm border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all duration-200 flex overflow-hidden ${className}`}
        >
            <div className={`w-[3px] shrink-0 ${palette.accentBg}`} />

            <div className="p-4 flex-1 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                    <div className={`w-10 h-10 rounded-sm ${palette.iconBg} flex items-center justify-center shrink-0`}>
                        {Icon ? <Icon className="w-5 h-5" /> : null}
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase truncate">
                            {title}
                        </p>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className="text-xl font-bold text-slate-900 tracking-tight leading-none">
                                {value}
                            </span>
                            {unit ? (
                                <span className="text-xs font-medium text-slate-500 truncate">{unit}</span>
                            ) : null}
                        </div>
                        {subtitle ? (
                            <p className={`text-[11px] mt-1 font-medium truncate ${palette.subtitleColor}`}>
                                {subtitle}
                            </p>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
}
