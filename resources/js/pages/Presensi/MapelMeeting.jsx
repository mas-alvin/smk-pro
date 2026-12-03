import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import { setLessonMeetingDetailCache } from '../../store/slices/attendanceSlice';

export default function MapelMeeting({ code, meetingNumber }) {
    const dispatch = useDispatch();
    const detailKey = `${code}|${meetingNumber}`;
    const cached = useSelector((state) => state.attendance?.lessonMeetingCache?.meetingDetail?.[detailKey]);

    const [meeting, setMeeting] = useState(cached?.meeting || null);
    const [entries, setEntries] = useState(cached?.entries || []);
    const [isLoading, setIsLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const fetchDetail = useCallback(async (force = false) => {
        if (!force && cached) {
            setMeeting(cached.meeting);
            setEntries(cached.entries);
            return;
        }
        setIsLoading(true);
        try {
            const res = await fetch(`/presensi/mapel/${encodeURIComponent(code)}/pertemuan/${meetingNumber}/detail`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal memuat data pertemuan.');
            const json = await res.json();
            setMeeting(json.meeting);
            setEntries(json.entries || []);
            dispatch(setLessonMeetingDetailCache({ key: detailKey, meeting: json.meeting, entries: json.entries || [] }));
        } catch (err) {
            toast.error(err.message || 'Gagal memuat detail pertemuan.');
        } finally {
            setIsLoading(false);
        }
    }, [code, meetingNumber, detailKey, cached, dispatch]);

    useEffect(() => {
        fetchDetail(false);
    }, [fetchDetail]);

    const updateStatus = (personId, finalStatus) => {
        setEntries((prev) =>
            prev.map((row) => (row.person_id === personId ? { ...row, final_status: finalStatus } : row)),
        );
    };

    const handleSave = async (finalize = false) => {
        if (!meeting || saving) return;
        setSaving(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/presensi/mapel/pertemuan/${meeting.id}/absensi`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({
                    entries: entries.map((e) => ({
                        person_id: e.person_id,
                        final_status: e.final_status,
                        override_reason: e.override_reason || null,
                    })),
                    finalize,
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.message || 'Gagal menyimpan presensi pertemuan.');
                return;
            }
            toast.success(json.message || 'Presensi pertemuan disimpan.');
            fetchDetail(true);
        } finally {
            setSaving(false);
        }
    };

    return (
        <AppLayout>
            <div className="space-y-6">
                <PageHeader
                    title={`Pertemuan ke-${meetingNumber}: ${code}`}
                    subtitle={meeting ? `${meeting.subject_name} • ${meeting.class_name} (${meeting.meeting_date})` : 'Verifikasi kehadiran siswa per pertemuan'}
                    breadcrumbs={[
                        { label: 'Presensi', href: '/presensi' },
                        { label: 'Jurnal Mapel', href: '/presensi/mapel' },
                        { label: code, href: `/presensi/mapel/${code}` },
                        { label: `Pertemuan ${meetingNumber}` },
                    ]}
                    actions={
                        meeting && (
                            <div className="flex items-center gap-2">
                                <button type="button" disabled={saving} onClick={() => handleSave(false)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                    Simpan Draft
                                </button>
                                <button type="button" disabled={saving} onClick={() => handleSave(true)} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700">
                                    Finalisasi Jurnal
                                </button>
                            </div>
                        )
                    }
                />

                {isLoading && !meeting ? (
                    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                        {Array.from({ length: 5 }).map((_, idx) => (
                            <div key={idx} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                        ))}
                    </div>
                ) : !meeting ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        Pertemuan ke-{meetingNumber} untuk {code} belum dibuka.
                    </div>
                ) : (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                            <span className="font-semibold">Topik Materi:</span> {meeting.journal_topic}
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="py-2.5 px-3">Siswa</th>
                                        <th className="py-2.5 px-3">Rekomendasi Gerbang</th>
                                        <th className="py-2.5 px-3">Status Jurnal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {entries.map((row) => (
                                        <tr key={row.person_id}>
                                            <td className="py-2.5 px-3 font-semibold text-slate-800">{row.student_name}</td>
                                            <td className="py-2.5 px-3">
                                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">{row.recommended_status}</span>
                                            </td>
                                            <td className="py-2.5 px-3">
                                                <div className="flex gap-1.5">
                                                    {['HADIR', 'IZIN', 'SAKIT', 'ALPA'].map((st) => (
                                                        <button
                                                            key={st}
                                                            type="button"
                                                            onClick={() => updateStatus(row.person_id, st)}
                                                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                                                row.final_status === st
                                                                    ? st === 'HADIR'
                                                                        ? 'bg-emerald-600 text-white'
                                                                        : st === 'ALPA'
                                                                          ? 'bg-rose-600 text-white'
                                                                          : 'bg-amber-500 text-white'
                                                                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                                                            }`}
                                                        >
                                                            {st}
                                                        </button>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
