import React, { useMemo, useState } from 'react';
import { defineChart } from '@tanstack/charts';
import { pie, polar, radialArc } from '@tanstack/charts/polar';
import { Chart } from '@tanstack/charts/react';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { ChevronDown, PieChart } from 'lucide-react';

const COMPOSITION_ITEMS = [
    { label: 'Tinggal di Asrama', unitLabel: 'ASRAMA', value: 86, color: '#059669' },
    { label: 'Anak Kos Mitra', unitLabel: 'ANAK KOS', value: 18, color: '#2563eb' },
    { label: 'Reguler (Pulang Pergi)', unitLabel: 'REGULER', value: 22, color: '#7c3aed' },
    { label: 'Izin / Tugas Luar', unitLabel: 'IZIN', value: 4, color: '#f59e0b' },
];

export default function CompositionDonutChart() {
    const [activeIdx, setActiveIdx] = useState(0);
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const activeItem = COMPOSITION_ITEMS[activeIdx] || COMPOSITION_ITEMS[0];

    const definition = useMemo(() => {
        const slices = pie(COMPOSITION_ITEMS, { value: 'value', gapAngle: 0.03 });
        return defineChart({
            marks: [
                polar({
                    inset: 8,
                    radiusRatio: 0.88,
                    marks: [
                        radialArc(slices, {
                            innerRadius: ({ radius }) => radius * 0.62,
                            cornerRadius: 4,
                            color: 'label',
                            key: 'label',
                        }),
                    ],
                    scales: {
                        angle: null,
                        radius: null,
                    },
                }),
            ],
            scales: {
                x: null,
                y: null,
            },
            color: {
                domain: COMPOSITION_ITEMS.map((item) => item.label),
                scale: () => scaleOrdinal().range(COMPOSITION_ITEMS.map((item) => item.color)),
            },
            svgAnimation: true,
        });
    }, []);

    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-sm bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                        <PieChart className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-slate-800 text-sm md:text-base">Komposisi Domisili &amp; Izin</h3>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                                TanStack Polar
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Distribusi asrama, anak kos, reguler, dan perizinan siswa
                        </p>
                    </div>
                </div>

                <div className="relative shrink-0">
                    <button
                        type="button"
                        onClick={() => setDropdownOpen((v) => !v)}
                        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-sm hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                        <span>{activeItem.label}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                    {dropdownOpen ? (
                        <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-sm shadow-lg border border-slate-200 py-1 z-20 text-xs">
                            {COMPOSITION_ITEMS.map((item, idx) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => {
                                        setActiveIdx(idx);
                                        setDropdownOpen(false);
                                    }}
                                    className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer ${
                                        activeIdx === idx
                                            ? 'text-emerald-700 font-semibold bg-emerald-50/50'
                                            : 'text-slate-700'
                                    }`}
                                >
                                    <span>{item.label}</span>
                                    <span className="text-[10px] text-slate-400">{item.value}</span>
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>
            </div>

            <div className="relative my-4 flex items-center justify-center h-64">
                <div className="w-full h-full max-w-[260px]">
                    <Chart
                        definition={definition}
                        height={256}
                        ariaLabel="Komposisi domisili siswa"
                    />
                </div>

                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                    <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        {activeItem.value}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                        {activeItem.unitLabel}
                    </span>
                </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-1.5 text-xs">
                {COMPOSITION_ITEMS.map((item, idx) => (
                    <button
                        key={item.label}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-all duration-150 cursor-pointer ${
                            activeIdx === idx
                                ? 'bg-slate-900 text-white shadow-xs font-semibold'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80 font-medium'
                        }`}
                    >
                        <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                        />
                        <span>{item.label}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
