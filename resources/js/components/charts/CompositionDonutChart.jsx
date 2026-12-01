import React, { useMemo, useState } from 'react';
import { defineChart } from '@tanstack/charts';
import { pie, polar, radialArc } from '@tanstack/charts/polar';
import { Chart } from '@tanstack/charts/react';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { PieChart, TrendingUp } from 'lucide-react';
import { Badge, Select } from '../ui';

const DEFAULT_ATTENDANCE = [
    { label: 'Hadir Tepat Waktu', unitLabel: 'Tepat Waktu', value: 468, color: '#059669' },
    { label: 'Izin / PKL Industri', unitLabel: 'PKL / Izin', value: 38, color: '#2563eb' },
    { label: 'Terlambat Tap', unitLabel: 'Terlambat', value: 14, color: '#f59e0b' },
    { label: 'Presensi Otomatis', unitLabel: 'Otomatis', value: 12, color: '#7c3aed' },
    { label: 'Belum Tap / Alpa', unitLabel: 'Alpa', value: 10, color: '#e11d48' },
];

export default function CompositionDonutChart({ attendanceBreakdown = DEFAULT_ATTENDANCE, programs = [] }) {
    const [datasetKey, setDatasetKey] = useState('attendance'); // attendance | major
    const [activeIdx, setActiveIdx] = useState(null); // null shows total inside center like shadcn Donut with Text

    const items = useMemo(() => {
        if (datasetKey === 'major' && programs.length > 0) {
            const palette = ['#059669', '#2563eb', '#7c3aed', '#f59e0b', '#0891b2'];
            return programs.map((p, idx) => ({
                label: p.program,
                unitLabel: p.program,
                value: Number(p.male || 0) + Number(p.female || 0),
                color: palette[idx % palette.length],
            }));
        }
        return attendanceBreakdown.length > 0 ? attendanceBreakdown : DEFAULT_ATTENDANCE;
    }, [datasetKey, attendanceBreakdown, programs]);

    const grandTotal = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.value || 0), 0),
        [items],
    );

    const focusedItem = activeIdx !== null && items[activeIdx] ? items[activeIdx] : null;
    const centerValue = focusedItem ? focusedItem.value : grandTotal;
    const centerLabel = focusedItem ? focusedItem.unitLabel : datasetKey === 'attendance' ? 'Total Kehadiran' : 'Total Siswa';

    const definition = useMemo(() => {
        const slices = pie(items, { value: 'value', gapAngle: 0.03 });
        return defineChart({
            marks: [
                polar({
                    inset: 8,
                    radiusRatio: 0.88,
                    marks: [
                        radialArc(slices, {
                            innerRadius: ({ radius }) => radius * 0.64,
                            cornerRadius: 3,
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
                domain: items.map((item) => item.label),
                scale: () => scaleOrdinal().range(items.map((item) => item.color)),
            },
            svgAnimation: true,
        });
    }, [items]);

    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col justify-between h-full">
            {/* shadcn CardHeader Style */}
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-sm bg-blue-50 border border-blue-200/70 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                        <PieChart className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-sm truncate">Pie Chart - Donut with Text</h3>
                            <Badge tone="slate" className="font-mono text-[10px]">shadcn/ui</Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                            Semester Ganjil 2026/2027
                        </p>
                    </div>
                </div>

                <Select
                    size="sm"
                    value={datasetKey}
                    onChange={(e) => {
                        setDatasetKey(e.target.value);
                        setActiveIdx(null);
                    }}
                    options={[
                        { value: 'attendance', label: 'Kehadiran' },
                        { value: 'major', label: 'Per Jurusan' },
                    ]}
                    containerClassName="w-28 shrink-0"
                />
            </div>

            {/* Donut SVG + Centered Text Inside Hole */}
            <div className="px-5 pt-4 pb-2 flex-1 flex flex-col items-center justify-center">
                <div className="relative flex items-center justify-center h-56 w-full">
                    <div className="w-full h-full max-w-[235px]">
                        <Chart
                            definition={definition}
                            height={224}
                            ariaLabel="Pie Chart - Donut with Text"
                        />
                    </div>

                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none text-center px-6">
                        <span className="text-3xl font-extrabold text-slate-900 tracking-tight leading-none">
                            {centerValue.toLocaleString('id-ID')}
                        </span>
                        <span className="text-xs font-medium text-slate-500 mt-1">
                            {centerLabel}
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
                    {items.map((item, idx) => {
                        const selected = activeIdx === idx;
                        return (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() => setActiveIdx(selected ? null : idx)}
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] transition-colors cursor-pointer ${
                                    selected
                                        ? 'bg-slate-900 text-white font-semibold'
                                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80 font-medium'
                                }`}
                            >
                                <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: item.color }}
                                />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* shadcn CardFooter Trend Caption */}
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/40 text-xs space-y-0.5">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <span>Tingkat kehadiran naik 2.4% bulan ini</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-[11px] text-slate-500">
                    Menampilkan total distribusi siswa &amp; status kehadiran aktif
                </p>
            </div>
        </div>
    );
}
