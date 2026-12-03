import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/tables/DataTable';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';
import { invalidateLessonMeetingCache, setLessonMeetingListCache } from '../../store/slices/attendanceSlice';

export default function MapelShow({ code }) {
    const dispatch = useDispatch();
    const subjectCache = useSelector((state) => state.attendance?.lessonMeetingCache?.bySubject?.[code]);

    const [isLoading, setIsLoading] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState({
        schedule_id: '',
        meeting_number: 1,
        meeting_date: new Date().toISOString().slice(0, 10),
        journal_topic: '',
        learning_objective: '',
    });

    const abortRef = useRef(null);

    const items = subjectCache?.items || [];
    const schedules = subjectCache?.schedules || [];
    const summary = subjectCache?.summary || {};

    const fetchMeetings = useCallback(async (force = false) => {
        if (!force && subjectCache) return;
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setIsLoading(true);
        try {
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/records?per_page=20`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!res.ok) throw new Error('Gagal memuat daftar pertemuan.');
            const json = await res.json();
            dispatch(
                setLessonMeetingListCache({
                    subjectCode: code,
                    items: json.data || [],
                    meta: json.meta || { current_page: 1, last_page: 1, per_page: 20, total: 0 },
                    schedules: json.schedules || [],
                    summary: json.summary || {},
                }),
            );
        } catch (err) {
            if (err.name !== 'AbortError') toast.error(err.message || 'Gagal memuat data.');
        } finally {
            setIsLoading(false);
        }
    }, [code, subjectCache, dispatch]);

    useEffect(() => {
        fetchMeetings(false);
        return () => {
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchMeetings]);

    const handleCreate = async (e) => {
        e.preventDefault();
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const res = await fetch('/presensi/mapel/pertemuan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify({
                ...form,
                schedule_id: Number(form.schedule_id),
                meeting_number: Number(form.meeting_number),
            }),
        });
        const json = await res.json();
        if (!res.ok) {
            toast.error(json.message || 'Gagal membuka pertemuan.');
            return;
        }
        toast.success(json.message || 'Pertemuan dibuka.');
        setModalOpen(false);
        dispatch(invalidateLessonMeetingCache({ subjectCode: code }));
        fetchMeetings(true);
    };

    const handleExportExcel = () => {
        exportGenericTableToExcel({
            fileName: `jurnal-${code}`,
            title: `Jurnal Pertemuan ${code}`,
            columns: ['Pertemuan', 'Tanggal', 'Kelas', 'Materi', 'Status'],
            rows: items.map((r) => [`P${r.meeting_number}`, r.meeting_date, r.class_name, r.journal_topic, r.status]),
        });
    };

    const handleExportPdf = () => {
        exportGenericTableToPdf({
            fileName: `jurnal-${code}`,
            title: `Jurnal Pertemuan ${code}`,
            columns: ['Pertemuan', 'Tanggal', 'Kelas', 'Materi', 'Status'],
            rows: items.map((r) => [`P${r.meeting_number}`, r.meeting_date, r.class_name, r.journal_topic, r.status]),
        });
    };

    const columns = [
        { key: 'meeting_number', label: 'Pertemuan', render: (row) => <span className="font-bold text-indigo-700">Pertemuan {row.meeting_number}</span> },
        { key: 'meeting_date', label: 'Tanggal', render: (row) => <span className="text-xs text-slate-600">{row.meeting_date}</span> },
        { key: 'class_name', label: 'Rombel', render: (row) => <span className="text-sm font-medium text-slate-700">{row.class_name || '-'}</span> },
        { key: 'journal_topic', label: 'Topik Materi', render: (row) => <span className="text-sm text-slate-800">{row.journal_topic}</span> },
        {
            key: 'status',
            label: 'Status',
            render: (row) => (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.status === 'FINALIZED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {row.status}
                </span>
            ),
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (row) => (
                <Link href={`/presensi/mapel/${code}/pertemuan/${row.meeting_number}`} className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700">
                    Presensi Siswa
                </Link>
            ),
        },
    ];

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title={`Jurnal Pertemuan: ${code}`}
                    subtitle="Daftar pertemuan pembelajaran dan rekap absensi kelas"
                    breadcrumbs={[
                        { label: 'Presensi', href: '/presensi' },
                        { label: 'Jurnal Mapel', href: '/presensi/mapel' },
                        { label: code },
                    ]}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" onClick={handleExportExcel} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                Ekspor Excel
                            </button>
                            <button type="button" onClick={handleExportPdf} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                Ekspor PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setForm({
                                        schedule_id: schedules[0]?.id ? String(schedules[0].id) : '',
                                        meeting_number: (items[0]?.meeting_number ?? 0) + 1,
                                        meeting_date: new Date().toISOString().slice(0, 10),
                                        journal_topic: '',
                                        learning_objective: '',
                                    });
                                    setModalOpen(true);
                                }}
                                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                                + Buka Pertemuan Baru
                            </button>
                        </div>
                    }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Total Pertemuan</div>
                        <div className="mt-1 text-2xl font-bold text-slate-800">{summary.total_meetings ?? 0}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-medium text-slate-500">Pertemuan Difinalisasi</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600">{summary.finalized_count ?? 0}</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    {isLoading && !subjectCache ? (
                        <div className="space-y-3 py-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={items} preferenceKey="presensi_mapel_show_columns" persistColumns emptyMessage="Belum ada pertemuan dibuka untuk mata pelajaran ini." />
                    )}
                </div>
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800">Buka Pertemuan Baru</h3>
                        <form onSubmit={handleCreate} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Jadwal Rombel</label>
                                <select required value={form.schedule_id} onChange={(e) => setForm((f) => ({ ...f, schedule_id: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                                    <option value="">Pilih jadwal...</option>
                                    {schedules.map((s) => (
                                        <option key={s.id} value={s.id}>{s.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Pertemuan Ke-</label>
                                    <input type="number" min="1" max="16" required value={form.meeting_number} onChange={(e) => setForm((f) => ({ ...f, meeting_number: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600">Tanggal</label>
                                    <input type="date" required value={form.meeting_date} onChange={(e) => setForm((f) => ({ ...f, meeting_date: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600">Topik / Materi Pembelajaran</label>
                                <textarea rows={3} required value={form.journal_topic} onChange={(e) => setForm((f) => ({ ...f, journal_topic: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600">Batal</button>
                                <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white">Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
