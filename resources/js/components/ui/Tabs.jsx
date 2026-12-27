import React from 'react';

function ChromeTabFillet({ side = 'left' }) {
    return (
        <svg
            aria-hidden="true"
            width="7"
            height="7"
            viewBox="0 0 7 7"
            className={`pointer-events-none absolute bottom-0 z-20 ${
                side === 'left' ? '-left-[6px]' : '-right-[6px] scale-x-[-1]'
            }`}
        >
            <path
                d="M 7 0 L 6.5 0 L 6.5 0.5 A 6 6 0 0 1 0.5 6.5 L 0 6.5 L 0 7 L 7 7 Z"
                className="fill-white dark:fill-slate-900"
            />
            <path
                d="M 6.5 0 L 6.5 0.5 A 6 6 0 0 1 0.5 6.5 L 0 6.5"
                fill="none"
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeWidth="1"
            />
        </svg>
    );
}

export default function Tabs({
    tabs = [],
    activeTab,
    onChange,
    actions = null,
    children,
    className = '',
    bodyClassName = 'p-5',
}) {
    return (
        <div className={`w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-sm shadow-2xs overflow-hidden ${className}`}>
            {/* Flush Chrome-style Tab Strip Inside Card (Zero Top/Left Gap & Zero Right Scroll Overflow) */}
            <div className="relative bg-slate-100/90 dark:bg-slate-950/90 flex flex-col sm:flex-row sm:items-stretch justify-between">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-slate-200 dark:bg-slate-700 z-0"
                />

                <div
                    role="tablist"
                    className="relative z-10 flex-1 flex items-stretch overflow-x-auto overflow-y-hidden min-w-0"
                >
                    {tabs.map((tab, idx) => {
                        const isActive = activeTab === tab.id;
                        const isFirst = idx === 0;
                        const isLast = idx === tabs.length - 1;
                        const nextTab = tabs[idx + 1];
                        const isNextActive = nextTab && activeTab === nextTab.id;
                        const TabIcon = tab.icon;

                        const activeEdgeClasses = isFirst
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-bold border-r border-slate-200 dark:border-slate-700 rounded-tr-[6px] z-10'
                            : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-bold border-l border-r border-slate-200 dark:border-slate-700 rounded-t-[6px] z-10';

                        return (
                            <React.Fragment key={tab.id}>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => onChange?.(tab.id)}
                                    className={`relative inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 text-xs whitespace-nowrap transition-colors cursor-pointer select-none ${
                                        isLast ? 'mr-2' : ''
                                    } ${
                                        isActive
                                            ? activeEdgeClasses
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-800/60 font-medium rounded-t-[6px]'
                                    }`}
                                >
                                    {isActive ? (
                                        <>
                                            {!isFirst ? <ChromeTabFillet side="left" /> : null}
                                            <ChromeTabFillet side="right" />
                                        </>
                                    ) : null}

                                    {TabIcon ? (
                                        <TabIcon
                                            className={`w-3.5 h-3.5 shrink-0 ${
                                                isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                                            }`}
                                        />
                                    ) : null}
                                    <span>{tab.label}</span>
                                    {tab.badge !== undefined && tab.badge !== null ? (
                                        <span
                                            className={`px-1.5 py-0.2 rounded-sm text-[10px] font-bold ${
                                                isActive
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80'
                                                    : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                            }`}
                                        >
                                            {tab.badge}
                                        </span>
                                    ) : null}
                                </button>

                                {nextTab && !isActive && !isNextActive ? (
                                    <span
                                        aria-hidden="true"
                                        className="self-center h-3.5 w-px bg-slate-300/80 dark:bg-slate-700 mx-0.5 shrink-0"
                                    />
                                ) : null}
                            </React.Fragment>
                        );
                    })}
                </div>

                {actions ? <div className="relative z-10 px-3 py-1.5 flex items-center gap-2 shrink-0">{actions}</div> : null}
            </div>

            {/* Unified Tab Body Inside Same Card */}
            <div className={`bg-white dark:bg-slate-900 ${bodyClassName}`}>{children}</div>
        </div>
    );
}
