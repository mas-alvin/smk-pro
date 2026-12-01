import React, { useMemo, useState } from 'react';
import { barY, defineChart, groupBy, text } from '@tanstack/charts';
import { Chart } from '@tanstack/charts/react';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { tooltip } from '@tanstack/charts/tooltip';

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

const SHORT_PROGRAM = {
    'Tata Busana': 'Busana',
    Akuntansi: 'AKL',
};

const REDUCER_METRICS = [
    { id: 'attendance', label: 'Mean Kehadiran (%)', field: 'attendance', axisLabel: 'Mean kehadiran (%)' },
    { id: 'students', label: 'Mean Siswa / Rombel', field: 'students', axisLabel: 'Mean siswa / rombel' },
    { id: 'points', label: 'Mean Poin Prestasi', field: 'points', axisLabel: 'Mean poin prestasi' },
];

export default function ProgramBarChart({ observations = DEFAULT_OBSERVATIONS }) {
    const [metricId, setMetricId] = useState('attendance');

    const sourceRows = observations && observations.length > 0 ? observations : DEFAULT_OBSERVATIONS;
    const activeMetric = REDUCER_METRICS.find((m) => m.id === metricId) || REDUCER_METRICS[0];

    const reducedRows = useMemo(() => {
        const grouped = groupBy(sourceRows, {
            by: {
                program: 'program',
                gender: 'gender',
            },
            outputs: {
                meanValue: { value: activeMetric.field, reduce: 'mean' },
                sampleCount: { reduce: 'count' },
            },
        });

        const programOrder = [...new Set(sourceRows.map((row) => row.program))];

        return grouped
            .map((row) => {
                const value = Number(row.meanValue.toFixed(1));
                const shortName = SHORT_PROGRAM[row.program] || row.program;
                const genderCode = row.gender === 'Putra' ? 'Pa' : 'Pi';
                return {
                    ...row,
                    meanValue: value,
                    meanLabel: value.toLocaleString('en-US', {
                        minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
                        maximumFractionDigits: 1,
                    }),
                    barLabel: `${shortName} (${genderCode})`,
                };
            })
            .sort((a, b) => {
                const pDiff = programOrder.indexOf(a.program) - programOrder.indexOf(b.program);
                if (pDiff !== 0) {
                    return pDiff;
                }
                return a.gender === 'Putra' ? -1 : 1;
            });
    }, [sourceRows, activeMetric.field]);

    const definition = useMemo(() => {
        const categories = reducedRows.map((r) => r.barLabel);
        const maxVal = Math.max(...reducedRows.map((r) => r.meanValue), 10);

        return defineChart({
            marks: [
                barY(reducedRows, {
                    x: 'barLabel',
                    y: 'meanValue',
                    color: 'gender',
                    inset: 0,
                    radius: 0,
                }),
                text(reducedRows, {
                    x: 'barLabel',
                    y: 'meanValue',
                    text: 'meanLabel',
                    anchor: 'middle',
                    dy: -8,
                    fontSize: 11,
                    fontWeight: 600,
                    fill: '#0f172a',
                }),
            ],
            scales: {
                x: {
                    scale: () => scaleBand().domain(categories).padding(0.14),
                },
                y: {
                    scale: () => scaleLinear().domain([0, Math.ceil(maxVal * 1.15)]),
                    grid: true,
                    axis: { label: activeMetric.axisLabel },
                },
            },
            color: {
                domain: ['Putra', 'Putri'],
                scale: () => scaleOrdinal().range(['#0284c7', '#059669']),
            },
            svgAnimation: true,
            tooltip,
        });
    }, [reducedRows, activeMetric.axisLabel]);

    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col justify-between h-full">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h3 className="font-bold text-slate-900 text-sm tracking-tight">
                        Mean Statistik Rombel Putra &amp; Putri
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Rata-rata {sourceRows.length} observasi rombel menggunakan TanStack Mean Reducer Bars
                    </p>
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

            <div className="px-4 py-4 flex-1 flex items-center">
                <div className="relative h-72 w-full">
                    <Chart
                        definition={definition}
                        height={288}
                        ariaLabel="Grafik Mean Reducer Bars per program keahlian Putra dan Putri"
                    />
                </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-5">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-sm bg-[#0284c7] inline-block" />
                        <span className="text-slate-700 font-medium text-xs">Rombel Putra (Pa)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-sm bg-[#059669] inline-block" />
                        <span className="text-slate-700 font-medium text-xs">Rombel Putri (Pi)</span>
                    </div>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                    groupBy reduce: &apos;mean&apos;
                </span>
            </div>
        </div>
    );
}
