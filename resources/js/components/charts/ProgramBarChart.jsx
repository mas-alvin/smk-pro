import React, { useMemo, useState } from 'react';
import { barY, defineChart, group, groupBy } from '@tanstack/charts';
import { Chart } from '@tanstack/charts/react';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { tooltip } from '@tanstack/charts/tooltip';
import { BarChart3 } from 'lucide-react';
import { Badge } from '../ui';

const DEFAULT_OBSERVATIONS = [
    { program: 'RPL', rombel: 'X RPL 1', gender: 'Putra', attendance: 97.4, students: 34, points: 45 },
    { program: 'RPL', rombel: 'XI RPL 1', gender: 'Putra', attendance: 98.6, students: 34, points: 60 },
    { program: 'RPL', rombel: 'X RPL 2', gender: 'Putri', attendance: 98.2, students: 22, points: 52 },
    { program: 'RPL', rombel: 'XII RPL 1', gender: 'Putri', attendance: 99.1, students: 22, points: 75 },
    { program: 'TKJ', rombel: 'X TKJ 1', gender: 'Putra', attendance: 94.5, students: 36, points: 38 },
    { program: 'TKJ', rombel: 'XI TKJ 2', gender: 'Putra', attendance: 95.8, students: 36, points: 44 },
    { program: 'TKJ', rombel: 'XI TKJ 1', gender: 'Putri', attendance: 96.4, students: 15, points: 48 },
    { program: 'TKJ', rombel: 'XII TKJ 2', gender: 'Putri', attendance: 95.2, students: 15, points: 42 },
    { program: 'DKV', rombel: 'X DKV 1', gender: 'Putra', attendance: 95.1, students: 20, points: 35 },
    { program: 'DKV', rombel: 'XI DKV 1', gender: 'Putra', attendance: 96.3, students: 20, points: 40 },
    { program: 'DKV', rombel: 'X DKV 2', gender: 'Putri', attendance: 97.5, students: 26, points: 55 },
    { program: 'DKV', rombel: 'XII DKV 1', gender: 'Putri', attendance: 98.0, students: 26, points: 62 },
    { program: 'Tata Busana', rombel: 'X TB 1', gender: 'Putra', attendance: 94.8, students: 7, points: 30 },
    { program: 'Tata Busana', rombel: 'XI TB 1', gender: 'Putra', attendance: 95.4, students: 7, points: 34 },
    { program: 'Tata Busana', rombel: 'X TB 2', gender: 'Putri', attendance: 98.1, students: 29, points: 68 },
    { program: 'Tata Busana', rombel: 'XI TB 2', gender: 'Putri', attendance: 97.7, students: 29, points: 58 },
    { program: 'Akuntansi', rombel: 'X AKL 1', gender: 'Putra', attendance: 93.8, students: 13, points: 28 },
    { program: 'Akuntansi', rombel: 'XI AKL 1', gender: 'Putra', attendance: 94.6, students: 13, points: 32 },
    { program: 'Akuntansi', rombel: 'X AKL 2', gender: 'Putri', attendance: 96.9, students: 31, points: 49 },
    { program: 'Akuntansi', rombel: 'XII AKL 1', gender: 'Putri', attendance: 97.2, students: 31, points: 54 },
];

const REDUCER_METRICS = [
    { id: 'attendance', label: 'Mean Kehadiran (%)', field: 'attendance', axisLabel: 'Rata-Rata Kehadiran (%)' },
    { id: 'students', label: 'Mean Siswa / Rombel', field: 'students', axisLabel: 'Rata-Rata Siswa per Rombel' },
    { id: 'points', label: 'Mean Poin Prestasi', field: 'points', axisLabel: 'Rata-Rata Poin Prestasi' },
];

export default function ProgramBarChart({ observations = DEFAULT_OBSERVATIONS }) {
    const [metricId, setMetricId] = useState('attendance');

    const sourceRows = observations && observations.length > 0 ? observations : DEFAULT_OBSERVATIONS;
    const activeMetric = REDUCER_METRICS.find((m) => m.id === metricId) || REDUCER_METRICS[0];

    const reducedRows = useMemo(
        () =>
            groupBy(sourceRows, {
                by: {
                    program: 'program',
                    gender: 'gender',
                },
                outputs: {
                    meanValue: { value: activeMetric.field, reduce: 'mean' },
                    sampleCount: { reduce: 'count' },
                },
            }).map((row) => ({
                ...row,
                meanValue: Number(row.meanValue.toFixed(1)),
            })),
        [sourceRows, activeMetric.field],
    );

    const overallMean = useMemo(() => {
        if (!reducedRows.length) return '0';
        const avg = reducedRows.reduce((sum, r) => sum + r.meanValue, 0) / reducedRows.length;
        return avg.toFixed(1);
    }, [reducedRows]);

    const definition = useMemo(() => {
        const categories = [...new Set(reducedRows.map((r) => r.program))];

        return defineChart({
            marks: [
                barY(reducedRows, {
                    x: 'program',
                    y: 'meanValue',
                    z: 'gender',
                    color: 'gender',
                    layout: group({ padding: 0.16 }),
                    inset: 2,
                    radius: { end: 3 },
                }),
            ],
            scales: {
                x: {
                    scale: () => scaleBand().domain(categories).padding(0.24),
                },
                y: {
                    scale: scaleLinear,
                    nice: true,
                    grid: true,
                    axis: { label: activeMetric.axisLabel },
                },
            },
            color: {
                domain: ['Putra', 'Putri'],
                scale: () => scaleOrdinal().range(['#2563eb', '#059669']),
            },
            svgAnimation: true,
            tooltip,
        });
    }, [reducedRows, activeMetric.axisLabel]);

    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col justify-between h-full">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-sm bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-sm">
                                Rata-Rata Statistik per Program (Mean Reducer Bars)
                            </h3>
                            <Badge tone="emerald" className="font-mono text-[10px]">
                                groupBy reduce: &apos;mean&apos;
                            </Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Agregasi mean otomatis dari {sourceRows.length} observasi rombel Putra &amp; Putri via TanStack Charts
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1 self-start sm:self-auto bg-slate-50 p-1 rounded-sm border border-slate-200/80">
                    {REDUCER_METRICS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setMetricId(tab.id)}
                            className={`px-2.5 py-1 text-[11px] rounded-sm transition-all cursor-pointer whitespace-nowrap ${
                                metricId === tab.id
                                    ? 'bg-white text-slate-900 shadow-2xs font-semibold border border-slate-200/60'
                                    : 'text-slate-500 hover:text-slate-700 font-medium'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="px-5 py-4 flex-1 flex items-center">
                <div className="relative h-72 w-full">
                    <Chart
                        definition={definition}
                        height={288}
                        ariaLabel="Grafik Mean Reducer Bars per program keahlian"
                    />
                </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-sm bg-[#2563eb] inline-block" />
                        <span className="text-slate-600 font-medium text-xs">Rombel Putra</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-sm bg-[#059669] inline-block" />
                        <span className="text-slate-600 font-medium text-xs">Rombel Putri</span>
                    </div>
                </div>
                <Badge tone="emerald">
                    Mean Keseluruhan: {overallMean} {metricId === 'attendance' ? '%' : metricId === 'students' ? 'Siswa/Rombel' : 'Poin'}
                </Badge>
            </div>
        </div>
    );
}
