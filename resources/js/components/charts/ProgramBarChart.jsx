import React, { useMemo, useState } from 'react';
import { barY, defineChart, group } from '@tanstack/charts';
import { Chart } from '@tanstack/charts/react';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { tooltip } from '@tanstack/charts/tooltip';
import { BarChart3 } from 'lucide-react';

const DATASET_SERIES = {
    all: [
        { program: 'Tahfidz', gender: 'Putra', count: 48 },
        { program: 'Tahfidz', gender: 'Putri', count: 42 },
        { program: 'Kitab Salaf', gender: 'Putra', count: 56 },
        { program: 'Kitab Salaf', gender: 'Putri', count: 38 },
        { program: 'RPL', gender: 'Putra', count: 64 },
        { program: 'RPL', gender: 'Putri', count: 46 },
        { program: 'TKJ', gender: 'Putra', count: 58 },
        { program: 'TKJ', gender: 'Putri', count: 32 },
        { program: 'Tata Busana', gender: 'Putra', count: 18 },
        { program: 'Tata Busana', gender: 'Putri', count: 52 },
    ],
    smk: [
        { program: 'RPL', gender: 'Putra', count: 64 },
        { program: 'RPL', gender: 'Putri', count: 46 },
        { program: 'TKJ', gender: 'Putra', count: 58 },
        { program: 'TKJ', gender: 'Putri', count: 32 },
        { program: 'Tata Busana', gender: 'Putra', count: 18 },
        { program: 'Tata Busana', gender: 'Putri', count: 52 },
    ],
    pondok: [
        { program: 'Tahfidz', gender: 'Putra', count: 48 },
        { program: 'Tahfidz', gender: 'Putri', count: 42 },
        { program: 'Kitab Salaf', gender: 'Putra', count: 56 },
        { program: 'Kitab Salaf', gender: 'Putri', count: 38 },
    ],
};

export default function ProgramBarChart() {
    const [activeFilter, setActiveFilter] = useState('all');

    const definition = useMemo(() => {
        const rows = DATASET_SERIES[activeFilter] || DATASET_SERIES.all;
        const programs = [...new Set(rows.map((r) => r.program))];

        return defineChart({
            marks: [
                barY(rows, {
                    x: 'program',
                    y: 'count',
                    z: 'gender',
                    color: 'gender',
                    layout: group({ padding: 0.16 }),
                    inset: 2,
                    radius: { end: 4 },
                }),
            ],
            scales: {
                x: {
                    scale: () => scaleBand().domain(programs).padding(0.24),
                },
                y: {
                    scale: scaleLinear,
                    nice: true,
                    grid: true,
                    axis: { label: 'Jumlah Siswa / Santri' },
                },
            },
            color: {
                domain: ['Putra', 'Putri'],
                scale: () => scaleOrdinal().range(['#2563eb', '#059669']),
            },
            svgAnimation: true,
            tooltip,
        });
    }, [activeFilter]);

    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-sm bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                        <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-slate-800 text-sm md:text-base">
                                Rata-Rata Distribusi Siswa per Program
                            </h3>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded">
                                TanStack Charts
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Perbandingan populasi siswa putra dan putri pada tiap kejuruan dan program sekolah
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-50 p-1 rounded-sm border border-slate-200/80">
                    {[
                        { id: 'all', label: 'Semua Program' },
                        { id: 'smk', label: 'Unit SMK' },
                        { id: 'pondok', label: 'Unit Pondok' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveFilter(tab.id)}
                            className={`px-2.5 py-1 text-xs rounded-sm transition-all cursor-pointer ${
                                activeFilter === tab.id
                                    ? 'bg-white text-slate-800 shadow-2xs font-semibold border border-slate-200/60'
                                    : 'text-slate-500 hover:text-slate-700 font-medium'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="my-4 relative h-72 w-full">
                <Chart
                    definition={definition}
                    height={288}
                    ariaLabel="Grafik distribusi siswa per program"
                />
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-xs bg-[#2563eb] inline-block" />
                        <span className="text-slate-600 font-medium text-xs">Siswa Putra (Laki-laki)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-xs bg-[#059669] inline-block" />
                        <span className="text-slate-600 font-medium text-xs">Siswa Putri (Perempuan)</span>
                    </div>
                </div>
                <div className="text-[11px] text-slate-400">
                    Gaya visual: Bawaan TanStack Charts Bar Grammar
                </div>
            </div>
        </div>
    );
}
