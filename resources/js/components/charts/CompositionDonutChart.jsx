import React, { useEffect, useMemo, useState } from 'react';
import { defineChart } from '@tanstack/charts';
import { sunburst } from '@tanstack/charts/hierarchy/sunburst';
import { motion } from '@tanstack/charts/motion';
import { pie, polar, radialArc } from '@tanstack/charts/polar';
import { RendererChart } from '@tanstack/charts/react/tooltip';
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal';
import { tooltip } from '@tanstack/charts/tooltip';
import { TrendingUp } from 'lucide-react';
import { Select } from '../ui';

const STUDENT_PALETTE = ['#16a34a', '#f59e0b', '#0284c7', '#dc2626', '#6366f1'];
const TEACHER_PALETTE = ['#6d28d9', '#ea580c', '#0891b2', '#be185d', '#4f46e5'];

function normalizeBreakdown(source, palette, prefix, groupLabel) {
    const rows = Array.isArray(source) && source.length > 0
        ? source
        : [
              { label: 'Hadir Tepat Waktu', unitLabel: 'Tepat Waktu', value: 0 },
              { label: 'Terlambat Tap', unitLabel: 'Terlambat', value: 0 },
              { label: 'Izin / Sakit', unitLabel: 'Izin / Sakit', value: 0 },
              { label: 'Alpa / Tanpa Keterangan', unitLabel: 'Alpa', value: 0 },
          ];

    const mapped = rows.map((item, idx) => ({
        id: `${prefix}-${idx}`,
        parentId: `${prefix}-root`,
        label: item.label || item.unitLabel || `Kategori ${idx + 1}`,
        unitLabel: item.unitLabel || item.label || `Kategori ${idx + 1}`,
        groupLabel,
        displayName: `${groupLabel} • ${item.unitLabel || item.label}`,
        actualValue: Number(item.value || 0),
        value: Number(item.value || 0),
        color: palette[idx % palette.length],
        isPlaceholder: false,
    }));

    const total = mapped.reduce((sum, r) => sum + r.actualValue, 0);
    const nonZero = mapped.filter((m) => m.actualValue > 0);

    // Jika belum ada catatan sama sekali pada periode ini, tampilkan 4 segmen status berwarna lembut agar tetap informatif
    const chartNodes =
        nonZero.length > 0
            ? nonZero.map((m) => ({
                  ...m,
                  sharePct: total > 0 ? ((m.actualValue / total) * 100).toFixed(1) : '0.0',
              }))
            : mapped.map((m) => ({
                  ...m,
                  value: 1,
                  sharePct: '0.0',
                  isPlaceholder: true,
              }));

    return {
        mapped,
        chartNodes,
        hierarchy: [
            { id: `${prefix}-root`, parentId: null, displayName: groupLabel, value: 0, actualValue: 0, color: 'transparent' },
            ...chartNodes,
        ],
        total,
        hasData: total > 0,
    };
}

export default function CompositionDonutChart({
    attendanceBreakdown = [],
    teacherAttendanceBreakdown = [],
    programs = [],
    periodLabel = '1 Bulan Terakhir',
}) {
    const [datasetKey, setDatasetKey] = useState('attendance'); // attendance | major
    const [drillTarget, setDrillTarget] = useState('all'); // all | student | teacher
    const [activeStatusIdx, setActiveStatusIdx] = useState(null);
    const [isDark, setIsDark] = useState(() =>
        typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
    );

    useEffect(() => {
        if (typeof document === 'undefined') return undefined;
        const root = document.documentElement;
        const sync = () => setIsDark(root.classList.contains('dark'));
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    const ringStrokeColor = isDark ? '#0f172a' : '#ffffff';

    const chartRenderer = useMemo(
        () => motion({ initial: true, transition: { duration: 600, easing: 'ease-out' } }),
        [],
    );

    const studentSeries = useMemo(
        () => normalizeBreakdown(attendanceBreakdown, STUDENT_PALETTE, 'siswa', 'Siswa'),
        [attendanceBreakdown],
    );

    const teacherSeries = useMemo(
        () => normalizeBreakdown(teacherAttendanceBreakdown, TEACHER_PALETTE, 'guru', 'Guru'),
        [teacherAttendanceBreakdown],
    );

    const programItems = useMemo(() => {
        if (!Array.isArray(programs) || programs.length === 0) return [];
        const total = programs.reduce((acc, p) => acc + Number(p.male || 0) + Number(p.female || 0), 0);
        return programs.map((p, idx) => {
            const val = Number(p.male || 0) + Number(p.female || 0);
            return {
                label: p.label || p.program,
                unitLabel: p.program,
                male: Number(p.male || 0),
                female: Number(p.female || 0),
                value: val,
                sharePct: total > 0 ? ((val / total) * 100).toFixed(1) : '0.0',
                color: STUDENT_PALETTE[idx % STUDENT_PALETTE.length],
            };
        });
    }, [programs]);

    const programChartItems = useMemo(() => {
        const nonZero = programItems.filter((item) => item.value > 0);
        if (nonZero.length > 0) return nonZero;
        return [{ label: 'Belum Ada Data', unitLabel: 'Kosong', value: 1, sharePct: '0.0', color: '#cbd5e1', isEmpty: true }];
    }, [programItems]);

    const attendanceDefinition = useMemo(() => {
        const marks = [];

        if (drillTarget === 'all' || drillTarget === 'teacher') {
            marks.push(
                sunburst(teacherSeries.hierarchy, {
                    id: 'sunburst-guru',
                    nodeId: 'id',
                    parentId: 'parentId',
                    value: 'value',
                    rootId: 'guru-root',
                    visibleDepth: 1,
                    innerRadius: ({ radius }) => radius * (drillTarget === 'teacher' ? 0.48 : 0.36),
                    outerRadius: ({ radius }) => radius * (drillTarget === 'teacher' ? 0.94 : 0.63),
                    fill: (node) => node.data?.color || '#10b981',
                    fillOpacity: teacherSeries.hasData ? 0.95 : 0.35,
                    stroke: ringStrokeColor,
                    strokeWidth: 2,
                    color: (node) => node.data?.displayName || node.id,
                }),
            );
        }

        if (drillTarget === 'all' || drillTarget === 'student') {
            marks.push(
                sunburst(studentSeries.hierarchy, {
                    id: 'sunburst-siswa',
                    nodeId: 'id',
                    parentId: 'parentId',
                    value: 'value',
                    rootId: 'siswa-root',
                    visibleDepth: 1,
                    innerRadius: ({ radius }) => radius * (drillTarget === 'student' ? 0.48 : 0.66),
                    outerRadius: ({ radius }) => radius * 0.96,
                    fill: (node) => node.data?.color || '#059669',
                    fillOpacity: studentSeries.hasData ? 0.98 : 0.35,
                    stroke: ringStrokeColor,
                    strokeWidth: 2,
                    color: (node) => node.data?.displayName || node.id,
                }),
            );
        }

        return defineChart({
            marks: [
                polar({
                    inset: 4,
                    radiusRatio: 0.92,
                    marks,
                    scales: { angle: null, radius: null },
                }),
            ],
            scales: { x: null, y: null },
            tooltip,
        });
    }, [teacherSeries.hierarchy, teacherSeries.hasData, studentSeries.hierarchy, studentSeries.hasData, drillTarget, ringStrokeColor]);

    const majorDefinition = useMemo(() => {
        const slices = pie(programChartItems, { value: 'value', gapAngle: 0.015 });
        return defineChart({
            marks: [
                polar({
                    inset: 4,
                    radiusRatio: 0.9,
                    marks: [
                        radialArc(slices, {
                            innerRadius: ({ radius }) => radius * 0.62,
                            cornerRadius: 0,
                            color: 'unitLabel',
                            key: 'unitLabel',
                        }),
                    ],
                    scales: { angle: null, radius: null },
                }),
            ],
            scales: { x: null, y: null },
            color: {
                domain: programChartItems.map((item) => item.unitLabel),
                scale: () => scaleOrdinal().range(programChartItems.map((item) => item.color)),
            },
            tooltip,
        });
    }, [programChartItems]);

    const combinedTotal = studentSeries.total + teacherSeries.total;
    const majorTotal = programItems.reduce((sum, item) => sum + item.value, 0);

    const activeStudentRow =
        activeStatusIdx !== null && studentSeries.mapped[activeStatusIdx]
            ? studentSeries.mapped[activeStatusIdx]
            : null;
    const activeTeacherRow =
        activeStatusIdx !== null && teacherSeries.mapped[activeStatusIdx]
            ? teacherSeries.mapped[activeStatusIdx]
            : null;

    let centerTitle = '';
    let centerSubtitle = '';
    if (datasetKey === 'major') {
        const focusedMajor = activeStatusIdx !== null && programItems[activeStatusIdx] ? programItems[activeStatusIdx] : null;
        centerTitle = (focusedMajor ? focusedMajor.value : majorTotal).toLocaleString('id-ID');
        centerSubtitle = focusedMajor ? focusedMajor.unitLabel : 'Total Siswa';
    } else if (activeStudentRow || activeTeacherRow) {
        if (drillTarget === 'teacher') {
            centerTitle = (activeTeacherRow?.actualValue ?? 0).toLocaleString('id-ID');
            centerSubtitle = `Guru • ${activeTeacherRow?.unitLabel ?? ''}`;
        } else if (drillTarget === 'student') {
            centerTitle = (activeStudentRow?.actualValue ?? 0).toLocaleString('id-ID');
            centerSubtitle = `Siswa • ${activeStudentRow?.unitLabel ?? ''}`;
        } else {
            centerTitle = ((activeStudentRow?.actualValue ?? 0) + (activeTeacherRow?.actualValue ?? 0)).toLocaleString('id-ID');
            centerSubtitle = activeStudentRow?.unitLabel || activeTeacherRow?.unitLabel || '';
        }
    } else if (drillTarget === 'student') {
        centerTitle = studentSeries.total.toLocaleString('id-ID');
        centerSubtitle = 'Siswa (Luar)';
    } else if (drillTarget === 'teacher') {
        centerTitle = teacherSeries.total.toLocaleString('id-ID');
        centerSubtitle = 'Guru (Dalam)';
    } else {
        centerTitle = combinedTotal.toLocaleString('id-ID');
        centerSubtitle = 'Siswa & Guru';
    }

    const renderTooltipBody = ({ primaryPoint }) => {
        if (!primaryPoint?.datum) return null;

        if (datasetKey === 'major') {
            const d = primaryPoint.datum;
            if (d.isEmpty) {
                return (
                    <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 shadow-md text-xs whitespace-nowrap">
                        0 Siswa
                    </div>
                );
            }
            return (
                <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 shadow-md text-xs flex items-center gap-2 whitespace-nowrap">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span>
                        <strong className="font-bold">{d.value.toLocaleString('id-ID')}</strong> Siswa {d.unitLabel}
                    </span>
                </div>
            );
        }

        const nodeData = primaryPoint.datum?.data || primaryPoint.datum;
        const groupName = nodeData.groupLabel === 'Guru' ? 'Guru' : 'Siswa';
        const count = Number(nodeData.actualValue ?? 0).toLocaleString('id-ID');

        return (
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 shadow-md text-xs flex items-center gap-2 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: nodeData.color }} />
                <span>
                    <strong className="font-bold">{count}</strong> {groupName} {nodeData.unitLabel}
                </span>
            </div>
        );
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden flex flex-col justify-between h-full">
            {/* CardHeader */}
            <div className="px-5 pt-4 pb-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight truncate">
                        {datasetKey === 'attendance' ? 'Sunburst Kehadiran Siswa & Guru' : 'Sebaran Siswa per Jurusan'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {datasetKey === 'attendance'
                            ? `Ring Luar: Siswa • Ring Dalam: Guru (${periodLabel})`
                            : periodLabel}
                    </p>
                </div>

                <Select
                    size="sm"
                    value={datasetKey}
                    onChange={(e) => {
                        setDatasetKey(e.target.value);
                        setActiveStatusIdx(null);
                        setDrillTarget('all');
                    }}
                    options={[
                        { value: 'attendance', label: 'Kehadiran' },
                        { value: 'major', label: 'Per Jurusan' },
                    ]}
                    containerClassName="w-28 shrink-0"
                />
            </div>

            {/* Drill Ring Switcher */}
            {datasetKey === 'attendance' && (
                <div className="px-5 flex items-center justify-center gap-1">
                    {[
                        { key: 'all', label: 'Semua Ring' },
                        { key: 'student', label: 'Luar: Siswa' },
                        { key: 'teacher', label: 'Dalam: Guru' },
                    ].map((opt) => (
                        <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                                setDrillTarget(opt.key);
                                setActiveStatusIdx(null);
                            }}
                            className={`px-2 py-0.5 rounded-sm text-[11px] transition-colors cursor-pointer ${
                                drillTarget === opt.key
                                    ? 'bg-emerald-600 text-white font-semibold shadow-2xs'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}

            {/* Sunburst SVG + Interactive Center Label */}
            <div className="px-5 py-2 flex-1 flex flex-col items-center justify-center">
                <div className="relative flex items-center justify-center h-56 w-full">
                    <div className="w-full h-full max-w-[235px]">
                        <RendererChart
                            key={`${datasetKey}-${drillTarget}`}
                            renderer={chartRenderer}
                            definition={datasetKey === 'attendance' ? attendanceDefinition : majorDefinition}
                            height={224}
                            renderTooltipBody={renderTooltipBody}
                            ariaLabel="Sunburst Statistik Kehadiran Siswa dan Guru"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            if (drillTarget !== 'all' || activeStatusIdx !== null) {
                                setDrillTarget('all');
                                setActiveStatusIdx(null);
                            }
                        }}
                        className={`absolute inset-0 m-auto w-20 h-20 rounded-full flex flex-col items-center justify-center text-center px-1.5 select-none ${
                            drillTarget !== 'all' || activeStatusIdx !== null ? 'cursor-pointer' : 'pointer-events-none'
                        }`}
                        title={drillTarget !== 'all' ? 'Klik untuk kembali ke semua ring' : undefined}
                    >
                        <span className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                            {centerTitle}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                            {centerSubtitle}
                        </span>
                        {datasetKey === 'attendance' && drillTarget !== 'all' && (
                            <span className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                                ↑ semua
                            </span>
                        )}
                    </button>
                </div>

                {/* Compact Interactive Status / Category Chips */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
                    {(datasetKey === 'attendance' ? studentSeries.mapped : programItems).map((item, idx) => {
                        const selected = activeStatusIdx === idx;
                        const teacherVal = teacherSeries.mapped[idx]?.actualValue ?? 0;
                        const badgeValue =
                            datasetKey === 'attendance'
                                ? drillTarget === 'teacher'
                                    ? teacherVal
                                    : drillTarget === 'student'
                                      ? item.actualValue
                                      : `${item.actualValue} / ${teacherVal}`
                                : item.value;
                        return (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() => setActiveStatusIdx(selected ? null : idx)}
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] transition-colors cursor-pointer ${
                                    selected
                                        ? 'bg-slate-900 dark:bg-emerald-700 text-white font-semibold'
                                        : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 font-medium'
                                }`}
                            >
                                <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: item.color }}
                                />
                                <span>
                                    {item.unitLabel}: {badgeValue}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Footer */}
            <div className="px-5 pb-4 pt-2 flex flex-col items-center text-center text-xs space-y-1">
                <div className="flex items-center justify-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                    <span>
                        {datasetKey === 'attendance'
                            ? `Siswa: ${studentSeries.total.toLocaleString('id-ID')} • Guru: ${teacherSeries.total.toLocaleString('id-ID')}`
                            : `Total ${majorTotal.toLocaleString('id-ID')} siswa aktif terdaftar`}
                    </span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {datasetKey === 'attendance'
                        ? 'Arahkan kursor ke ring untuk rincian Hadir, Telat, Izin & Alpa'
                        : 'Komposisi siswa aktif per program keahlian'}
                </p>
            </div>
        </div>
    );
}
