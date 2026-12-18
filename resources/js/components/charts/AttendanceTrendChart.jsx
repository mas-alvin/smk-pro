import React, { useMemo, useState } from 'react';
import { barY, defineChart, text } from '@tanstack/charts';
import { motion } from '@tanstack/charts/motion';
import { RendererChart } from '@tanstack/charts/react/tooltip';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { tooltip } from '@tanstack/charts/tooltip';
import ProgramBarChart from './ProgramBarChart';

/**
 * Grafik Tren Kehadiran Siswa Periodik (Mingguan 1B / Bulanan 6B & 1T) dengan opsi lihat per Jurusan/Rombel.
 * Menggunakan @tanstack/charts/motion untuk animasi langsung pada elemen grafik dan tooltip eksekutif.
 */
export default function AttendanceTrendChart({
    period = '1m',
    periodLabel = '1 Bulan Terakhir',
    trendSeries = [],
    rombelObservations = [],
    loading = false,
}) {
    const [viewMode, setViewMode] = useState('trend'); // trend | rombel

    const chartRenderer = useMemo(
        () => motion({ initial: true, transition: { duration: 550, easing: 'ease-out' } }),
        [],
    );

    const chartRows = useMemo(() => {
        if (!Array.isArray(trendSeries) || trendSeries.length === 0) {
            return [];
        }
        return trendSeries.map((item) => ({
            ...item,
            seriesKey: Number(item.attendance_rate ?? 0) >= 85 ? 'Baik' : 'Perlu Pantauan',
            rateValue: Number(item.attendance_rate ?? 0),
            rateLabel: item.total > 0 ? `${Number(item.attendance_rate ?? 0).toFixed(1)}%` : '0%',
        }));
    }, [trendSeries]);

    const summaryCounts = useMemo(() => {
        return (trendSeries || []).reduce(
            (acc, row) => ({
                present: acc.present + Number(row.present || 0),
                late: acc.late + Number(row.late || 0),
                excused: acc.excused + Number(row.excused || 0),
                absent: acc.absent + Number(row.absent || 0),
                total: acc.total + Number(row.total || 0),
            }),
            { present: 0, late: 0, excused: 0, absent: 0, total: 0 },
        );
    }, [trendSeries]);

    const definition = useMemo(() => {
        const categories = chartRows.map((r) => r.label);
        return defineChart({
            marks: [
                barY(chartRows, {
                    x: 'label',
                    y: 'rateValue',
                    color: 'seriesKey',
                    inset: 0,
                    radius: 3,
                }),
                text(chartRows, {
                    x: 'label',
                    y: 'rateValue',
                    text: 'rateLabel',
                    anchor: 'middle',
                    dy: -8,
                    fontSize: 11,
                    fontWeight: 600,
                    fill: '#0f172a',
                }),
            ],
            scales: {
                x: {
                    scale: () => scaleBand().domain(categories).padding(period === '1y' ? 0.24 : 0.3),
                },
                y: {
                    scale: () => scaleLinear().domain([0, 110]),
                    grid: true,
                    axis: { label: 'Kehadiran Siswa (%)' },
                },
            },
            color: {
                domain: ['Baik', 'Perlu Pantauan'],
                scale: () => scaleOrdinal().range(['#059669', '#f59e0b']),
            },
            tooltip,
        });
    }, [chartRows, period]);

    const renderTrendTooltip = ({ primaryPoint }) => {
        const d = primaryPoint?.datum;
        if (!d) return null;

        return (
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 shadow-md text-xs flex items-center gap-2 whitespace-nowrap">
                <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: Number(d.attendance_rate ?? 0) >= 85 ? '#059669' : '#f59e0b' }}
                />
                <span>
                    <strong className="font-bold">{Number(d.attendance_rate ?? 0).toFixed(1)}%</strong> Hadir ({d.full_label || d.label})
                </span>
            </div>
        );
    };

    if (viewMode === 'rombel') {
        return (
            <ProgramBarChart
                observations={rombelObservations}
                headerActions={(
                    <div className="flex items-center gap-1 self-start sm:self-auto bg-slate-50 dark:bg-slate-800 p-1 rounded-sm border border-slate-200/80 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={() => setViewMode('trend')}
                            className="px-2.5 py-1 text-[11px] rounded-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 font-medium cursor-pointer"
                        >
                            Tren Waktu
                        </button>
                        <button
                            type="button"
                            className="px-2.5 py-1 text-[11px] rounded-sm bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-2xs font-semibold border border-slate-200/60 dark:border-slate-700"
                        >
                            Per Jurusan / Rombel
                        </button>
                    </div>
                )}
            />
        );
    }

    return (
        <div className="bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden flex flex-col justify-between h-full">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight">
                        Tren Kehadiran Siswa ({periodLabel})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {period === '1m'
                            ? 'Perbandingan persentase hadir siswa per minggu dalam 30 hari terakhir'
                            : `Rekap persentase hadir siswa per bulan selama ${periodLabel.toLowerCase()}`}
                    </p>
                </div>

                <div className="flex items-center gap-1 self-start sm:self-auto bg-slate-50 dark:bg-slate-800 p-1 rounded-sm border border-slate-200/80 dark:border-slate-700">
                    <button
                        type="button"
                        onClick={() => setViewMode('trend')}
                        className="px-2.5 py-1 text-[11px] rounded-sm bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-2xs font-semibold border border-slate-200/60 dark:border-slate-700 cursor-pointer"
                    >
                        Tren Waktu
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('rombel')}
                        className="px-2.5 py-1 text-[11px] rounded-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 font-medium cursor-pointer"
                    >
                        Per Jurusan / Rombel
                    </button>
                </div>
            </div>

            <div className="px-4 py-4 flex-1 flex items-center">
                {loading && chartRows.length === 0 ? (
                    <div className="h-72 w-full flex items-center justify-center text-xs text-slate-400">
                        Memuat tren kehadiran siswa...
                    </div>
                ) : chartRows.length === 0 ? (
                    <div className="h-72 w-full flex items-center justify-center text-xs text-slate-400">
                        Belum ada data presensi siswa pada periode {periodLabel}.
                    </div>
                ) : (
                    <div className="relative h-72 w-full">
                        <RendererChart
                            key={`trend-${period}`}
                            renderer={chartRenderer}
                            definition={definition}
                            height={288}
                            renderTooltipBody={renderTrendTooltip}
                            ariaLabel="Grafik Tren Kehadiran Siswa Periodik"
                        />
                    </div>
                )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#059669] inline-block" />
                        <span className="text-slate-700 dark:text-slate-300 font-medium">Kehadiran ≥ 85%</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b] inline-block" />
                        <span className="text-slate-700 dark:text-slate-300 font-medium">Perlu Pantauan (&lt; 85%)</span>
                    </div>
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Hadir {summaryCounts.present.toLocaleString('id-ID')} &bull; Telat {summaryCounts.late.toLocaleString('id-ID')} &bull; Izin/Sakit {summaryCounts.excused.toLocaleString('id-ID')} &bull; Alpa {summaryCounts.absent.toLocaleString('id-ID')}
                </span>
            </div>
        </div>
    );
}
