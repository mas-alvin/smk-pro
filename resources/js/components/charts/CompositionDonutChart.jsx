import React, { useMemo, useState } from 'react';
import { defineChart } from '@tanstack/charts';
import { pie, polar, radialArc } from '@tanstack/charts/polar';
import { Chart } from '@tanstack/charts/react';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { TrendingUp } from 'lucide-react';
import { Select } from '../ui';

const MONO_BLUE_PALETTE = ['#93c5fd', '#3b82f6', '#2563eb', '#1d4ed8', '#1e40af'];

const DEFAULT_ATTENDANCE = [
    { label: 'Hadir Tepat Waktu', unitLabel: 'Hadir', value: 468, color: MONO_BLUE_PALETTE[0] },
    { label: 'Izin / PKL Industri', unitLabel: 'PKL / Izin', value: 38, color: MONO_BLUE_PALETTE[1] },
    { label: 'Terlambat Tap', unitLabel: 'Terlambat', value: 14, color: MONO_BLUE_PALETTE[2] },
    { label: 'Presensi Otomatis', unitLabel: 'Otomatis', value: 12, color: MONO_BLUE_PALETTE[3] },
    { label: 'Belum Tap / Alpa', unitLabel: 'Alpa', value: 10, color: MONO_BLUE_PALETTE[4] },
];

export default function CompositionDonutChart({ attendanceBreakdown = DEFAULT_ATTENDANCE, programs = [] }) {
    const [datasetKey, setDatasetKey] = useState('attendance'); // attendance | major
    const [activeIdx, setActiveIdx] = useState(null);

    const items = useMemo(() => {
        if (datasetKey === 'major' && programs.length > 0) {
            return programs.map((p, idx) => ({
                label: p.program,
                unitLabel: p.program,
                value: Number(p.male || 0) + Number(p.female || 0),
                color: MONO_BLUE_PALETTE[idx % MONO_BLUE_PALETTE.length],
            }));
        }

        const source = attendanceBreakdown.length > 0 ? attendanceBreakdown : DEFAULT_ATTENDANCE;
        return source.map((item, idx) => ({
            ...item,
            color: MONO_BLUE_PALETTE[idx % MONO_BLUE_PALETTE.length],
        }));
    }, [datasetKey, attendanceBreakdown, programs]);

    const grandTotal = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.value || 0), 0),
        [items],
    );

    const focusedItem = activeIdx !== null && items[activeIdx] ? items[activeIdx] : null;
    const centerValue = focusedItem ? focusedItem.value : grandTotal;
    const centerLabel = focusedItem ? focusedItem.unitLabel : datasetKey === 'attendance' ? 'Kehadiran' : 'Siswa';

    const definition = useMemo(() => {
        const slices = pie(items, { value: 'value', gapAngle: 0.015 });
        return defineChart({
            marks: [
                polar({
                    inset: 4,
                    radiusRatio: 0.9,
                    marks: [
                        radialArc(slices, {
                            innerRadius: ({ radius }) => radius * 0.62,
                            cornerRadius: 0,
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
            {/* Minimalist shadcn Donut CardHeader */}
            <div className="px-5 pt-4 pb-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm tracking-tight truncate">
                        Pie Chart - Donut with Text
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                        Semester Ganjil 2026/2027
                    </p>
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
            <div className="px-5 py-2 flex-1 flex flex-col items-center justify-center">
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
                            {centerValue.toLocaleString('en-US')}
                        </span>
                        <span className="text-xs font-medium text-slate-500 mt-1">
                            {centerLabel}
                        </span>
                    </div>
                </div>

                {/* Compact Category Selector Dots */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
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
                                <span>{item.unitLabel}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Centered Minimalist shadcn CardFooter */}
            <div className="px-5 pb-4 pt-2 flex flex-col items-center text-center text-xs space-y-1">
                <div className="flex items-center justify-center gap-1.5 font-semibold text-slate-800">
                    <span>Tingkat kehadiran naik 2.4% bulan ini</span>
                    <TrendingUp className="w-3.5 h-3.5 text-slate-700" />
                </div>
                <p className="text-[11px] text-slate-500">
                    {datasetKey === 'attendance'
                        ? 'Menampilkan total distribusi status presensi siswa aktif'
                        : 'Menampilkan komposisi siswa aktif per program keahlian'}
                </p>
            </div>
        </div>
    );
}
