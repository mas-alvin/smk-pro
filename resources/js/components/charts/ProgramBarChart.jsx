import React, { useMemo } from 'react';
import { barY, defineChart, groupBy, text } from '@tanstack/charts';
import { motion } from '@tanstack/charts/motion';
import { RendererChart } from '@tanstack/charts/react/tooltip';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { tooltip } from '@tanstack/charts/tooltip';

const DEFAULT_OBSERVATIONS = [];

const SHORT_PROGRAM = {
    'Tata Busana': 'Busana',
    Akuntansi: 'AKL',
};

export default function ProgramBarChart({ observations = DEFAULT_OBSERVATIONS, headerActions = null }) {
    const sourceRows = observations && observations.length > 0 ? observations : DEFAULT_OBSERVATIONS;

    const chartRenderer = useMemo(
        () => motion({ initial: true, transition: { duration: 550, easing: 'ease-out' } }),
        [],
    );

    const reducedRows = useMemo(() => {
        if (sourceRows.length === 0) return [];

        const grouped = groupBy(sourceRows, {
            by: {
                program: 'program',
                gender: 'gender',
            },
            outputs: {
                meanValue: { value: 'attendance', reduce: 'mean' },
                sampleCount: { reduce: 'count' },
                totalStudents: { value: 'students', reduce: 'sum' },
            },
        });

        const programOrder = [...new Set(sourceRows.map((row) => row.program))];

        return grouped
            .map((row) => {
                const value = Number((row.meanValue ?? 0).toFixed(1));
                const shortName = SHORT_PROGRAM[row.program] || row.program;
                const genderCode = row.gender === 'Putra' ? 'Pa' : 'Pi';
                const rombelNames = sourceRows
                    .filter((item) => item.program === row.program && item.gender === row.gender)
                    .map((item) => item.rombel);
                return {
                    ...row,
                    meanValue: value,
                    meanLabel: `${value.toLocaleString('id-ID', {
                        minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
                        maximumFractionDigits: 1,
                    })}%`,
                    barLabel: `${shortName} (${genderCode})`,
                    rombelList: rombelNames.slice(0, 3).join(', ') + (rombelNames.length > 3 ? ` +${rombelNames.length - 3} lainnya` : ''),
                };
            })
            .sort((a, b) => {
                const pDiff = programOrder.indexOf(a.program) - programOrder.indexOf(b.program);
                if (pDiff !== 0) {
                    return pDiff;
                }
                return a.gender === 'Putra' ? -1 : 1;
            });
    }, [sourceRows]);

    const definition = useMemo(() => {
        const categories = reducedRows.map((r) => r.barLabel);

        return defineChart({
            marks: [
                barY(reducedRows, {
                    x: 'barLabel',
                    y: 'meanValue',
                    color: 'gender',
                    inset: 0,
                    radius: 3,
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
                    scale: () => scaleBand().domain(categories).padding(0.18),
                },
                y: {
                    scale: () => scaleLinear().domain([0, 110]),
                    grid: true,
                    axis: { label: 'Rata-rata Kehadiran (%)' },
                },
            },
            color: {
                domain: ['Putra', 'Putri'],
                scale: () => scaleOrdinal().range(['#0284c7', '#059669']),
            },
            tooltip,
        });
    }, [reducedRows]);

    const renderRombelTooltip = ({ primaryPoint }) => {
        const d = primaryPoint?.datum;
        if (!d) return null;

        return (
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 shadow-md text-xs flex items-center gap-2 whitespace-nowrap">
                <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: d.gender === 'Putra' ? '#0284c7' : '#059669' }}
                />
                <span>
                    <strong className="font-bold">{d.meanLabel}</strong> Hadir &bull; {d.program} ({d.gender})
                </span>
            </div>
        );
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden flex flex-col justify-between h-full">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight">
                        Kehadiran Siswa per Jurusan &amp; Unit
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Rata-rata persentase hadir dari {sourceRows.length} rombel aktif Putra &amp; Putri
                    </p>
                </div>

                {headerActions}
            </div>

            <div className="px-4 py-4 flex-1 flex items-center">
                {reducedRows.length === 0 ? (
                    <div className="h-72 w-full flex items-center justify-center text-xs text-slate-400">
                        Belum ada data rombel aktif untuk ditampilkan.
                    </div>
                ) : (
                    <div className="relative h-72 w-full">
                        <RendererChart
                            key="program-rombel"
                            renderer={chartRenderer}
                            definition={definition}
                            height={288}
                            renderTooltipBody={renderRombelTooltip}
                            ariaLabel="Grafik Kehadiran Siswa per Jurusan dan Unit"
                        />
                    </div>
                )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-5">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-sm bg-[#0284c7] inline-block" />
                        <span className="text-slate-700 dark:text-slate-300 font-medium text-xs">Rombel Putra (Pa)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-sm bg-[#059669] inline-block" />
                        <span className="text-slate-700 dark:text-slate-300 font-medium text-xs">Rombel Putri (Pi)</span>
                    </div>
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Arahkan kursor ke batang untuk detail rombel &amp; jumlah siswa
                </span>
            </div>
        </div>
    );
}
