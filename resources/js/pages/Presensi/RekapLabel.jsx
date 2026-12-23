import React, { useCallback, useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { AlertTriangle, FileSpreadsheet, FileText, Search, Tag, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import { Badge, Button, Select } from '../../components/ui';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';
import { getLabelTemplate, LABEL_TEMPLATE_OPTIONS } from '../../utils/journalLabelTemplates';

export default function PresensiRekapLabel() {
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState({ total_tags: 0, labeled_students: 0, urgent_tags: 0, active_labels: 0 });
    const [labelOptions, setLabelOptions] = useState([]);
    const [classOptions, setClassOptions] = useState([]);
    const [scheduleOptions, setScheduleOptions] = useState([]);

    const [search, setSearch] = useState('');
    const [severity, setSeverity] = useState('all');
    const [classId, setClassId] = useState('all');
    const [scheduleId, setScheduleId] = useState('all');
    const [labelId, setLabelId] = useState('all');
    const [isLoading, setIsLoading] = useState(false);

    const fetchRecap = useCallback(async () => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams();
            if (search.trim()) params.set('search', search.trim());
            if (severity !== 'all') params.set('severity', severity);
            if (classId !== 'all') params.set('class_id', classId);
            if (scheduleId !== 'all') params.set('schedule_id', scheduleId);
            if (labelId !== 'all') params.set('label_id', labelId);

            const res = await fetch(`/presensi/label/records?${params.toString()}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat rekap label siswa.');
            const json = await res.json();
            setRows(json.data || []);
            setSummary(json.summary || { total_tags: 0, labeled_students: 0, urgent_tags: 0, active_labels: 0 });
            setLabelOptions(json.label_options || []);
            setClassOptions(json.class_options || []);
            setScheduleOptions(json.schedule_options || []);
        } catch (err) {
            toast.error(err.message || 'Gagal memuat rekap label siswa.');
        } finally {
            setIsLoading(false);
        }
    }, [search, severity, classId, scheduleId, labelId]);

    useEffect(() => {
        const timer = window.setTimeout(fetchRecap, 250);
        return () => window.clearTimeout(timer);
    }, [fetchRecap]);

    const exportExcel = () => {
        exportGenericTableToExcel({
            fileName: 'rekap-label-siswa',
            title: 'Rekap Label Siswa Lintas Mapel & Pertemuan',
            columns: ['NISN', 'Nama Siswa', 'Rombel', 'Total Label', 'Ringkasan Label'],
            rows: rows.map((r) => [
                r.nisn,
                r.student_name,
                r.class_name,
                r.total_tags,
                (r.labels_summary || []).map((l) => `${l.name} (${l.count}x)`).join(', '),
            ]),
        });
    };

    const exportPdf = () => {
        exportGenericTableToPdf({
            fileName: 'rekap-label-siswa',
            title: 'Rekap Label Siswa Lintas Mapel & Pertemuan',
            columns: ['NISN', 'Nama Siswa', 'Rombel', 'Total Label', 'Ringkasan Label'],
            rows: rows.map((r) => [
                r.nisn,
                r.student_name,
                r.class_name,
                r.total_tags,
                (r.labels_summary || []).map((l) => `${l.name} (${l.count}x)`).join(', '),
            ]),
        });
    };

    return (
        <AppLayout
            title="Rekap Label Siswa"
            breadcrumb={[
                { label: 'Presensi', href: '/presensi/mapel' },
                { label: 'Rekap Label Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Tag}
                title="Rekap & Monitoring Label Siswa"
                description="Pantau seluruh catatan label siswa lintas mata pelajaran dan pertemuan. Guru melihat label miliknya sendiri, Admin dapat memantau seluruh jadwal."
                actions={(
                    <div className="flex flex-wrap gap-2">
                        <Button variant="soft-emerald" size="sm" leftIcon={FileSpreadsheet} onClick={exportExcel}>
                            Ekspor Excel
                        </Button>
                        <Button variant="soft-rose" size="sm" leftIcon={FileText} onClick={exportPdf}>
                            Ekspor PDF
                        </Button>
                    </div>
                )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="TOTAL PEMASANGAN LABEL" value={summary.total_tags} unit="Tag" subtitle="Seluruh pertemuan terfilter" color="blue" icon={Tag} />
                <StatCard title="SISWA BERLABEL" value={summary.labeled_students} unit="Siswa" subtitle="Memiliki minimal 1 catatan label" color="emerald" icon={Users} />
                <StatCard title="PERLU PERHATIAN" value={summary.urgent_tags} unit="Tag" subtitle="Kategori warning & danger" color="orange" icon={AlertTriangle} />
                <StatCard title="JENIS LABEL AKTIF" value={summary.active_labels} unit="Label" subtitle="Dipakai pada periode aktif" color="purple" icon={Tag} />
            </div>

            <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs p-4 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari siswa, NISN, label, mapel..."
                            className="w-full h-8 pl-8 pr-3 text-xs rounded-sm border border-slate-200 focus:outline-none focus:border-emerald-500"
                        />
                    </div>
                    <Select
                        inlinePrefix="Tingkat:"
                        size="sm"
                        value={severity}
                        onChange={(e) => setSeverity(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua' },
                            ...LABEL_TEMPLATE_OPTIONS.map((t) => ({ value: t.key, label: t.label })),
                        ]}
                    />
                    <Select
                        inlinePrefix="Rombel:"
                        size="sm"
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Rombel' },
                            ...classOptions.map((c) => ({ value: String(c.id), label: c.class_name })),
                        ]}
                    />
                    <Select
                        inlinePrefix="Mapel:"
                        size="sm"
                        value={scheduleId}
                        onChange={(e) => setScheduleId(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Mapel' },
                            ...scheduleOptions.map((s) => ({ value: String(s.id), label: `${s.subject_name} (${s.class_name})` })),
                        ]}
                    />
                    <Select
                        inlinePrefix="Label:"
                        size="sm"
                        value={labelId}
                        onChange={(e) => setLabelId(e.target.value)}
                        options={[
                            { value: 'all', label: 'Semua Label' },
                            ...labelOptions.map((l) => ({ value: String(l.id), label: l.name })),
                        ]}
                    />
                </div>

                {isLoading ? (
                    <div className="space-y-2 animate-pulse">
                        {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-slate-100 rounded-sm" />)}
                    </div>
                ) : rows.length === 0 ? (
                    <div className="rounded-sm border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-xs text-slate-500">
                        Belum ada data label siswa yang sesuai dengan filter.
                    </div>
                ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-sm">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                                <tr>
                                    <th className="px-3 py-2 w-10 text-center border-r border-slate-200">No</th>
                                    <th className="px-3 py-2 border-r border-slate-200 min-w-[180px]">Siswa</th>
                                    <th className="px-3 py-2 border-r border-slate-200 w-32">Rombel</th>
                                    <th className="px-3 py-2 text-center border-r border-slate-200 w-20">Total</th>
                                    <th className="px-3 py-2 border-r border-slate-200 min-w-[200px]">Ringkasan Label</th>
                                    <th className="px-3 py-2 min-w-[280px]">Rincian Mapel &amp; Pertemuan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {rows.map((st, idx) => (
                                    <tr key={st.person_id} className={idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                                        <td className="px-3 py-2.5 text-center text-slate-500 border-r border-slate-200">{idx + 1}</td>
                                        <td className="px-3 py-2.5 border-r border-slate-200">
                                            <Link href={`/civitas/siswa/${st.person_id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                                                {st.student_name}
                                            </Link>
                                            <div className="text-[11px] font-mono text-slate-400">NISN {st.nisn}</div>
                                        </td>
                                        <td className="px-3 py-2.5 border-r border-slate-200 text-slate-700">{st.class_name}</td>
                                        <td className="px-3 py-2.5 text-center font-bold text-slate-800 border-r border-slate-200">{st.total_tags}</td>
                                        <td className="px-3 py-2.5 border-r border-slate-200">
                                            <div className="flex flex-wrap gap-1.5">
                                                {(st.labels_summary || []).map((ls) => {
                                                    const tpl = getLabelTemplate(ls.severity);
                                                    return (
                                                        <Badge key={ls.id} tone={tpl.tone} dot className={tpl.badgeClass}>
                                                            {ls.name} &times;{ls.count}
                                                        </Badge>
                                                    );
                                                })}
                                            </div>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <div className="flex flex-col gap-1.5">
                                                {(st.entries || []).slice(0, 6).map((en) => {
                                                    const tpl = getLabelTemplate(en.severity);
                                                    return (
                                                        <div key={en.id} className="flex flex-wrap items-center gap-1.5">
                                                            <Link
                                                                href={`/presensi/mapel/${encodeURIComponent(en.subject_code)}/pertemuan/${en.meeting_number}?schedule_id=${en.schedule_id}`}
                                                                className="px-1.5 py-0.5 rounded-sm bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 font-mono text-[10px] font-semibold"
                                                            >
                                                                {en.subject_code} P{en.meeting_number}
                                                            </Link>
                                                            <Badge tone={tpl.tone} dot className={tpl.badgeClass}>
                                                                {en.label_name}
                                                            </Badge>
                                                            <span className="text-[10px] text-slate-400">{en.meeting_date}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
