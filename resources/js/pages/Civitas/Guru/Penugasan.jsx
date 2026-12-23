import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { CalendarClock, MapPin, Plus, UserCheck } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import Modal from '../../../components/common/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/Textarea';
import {
    patchTeacherAssignmentAfterMutation,
    setTeacherAssignmentDetailCache,
    setTeacherAssignmentPageCache,
} from '../../../store/slices/civitasSlice';
import { clampNumber, sanitizeText, useActionLock } from '../../../utils/security';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function CivitasGuruPenugasan() {
    const dispatch = useDispatch();
    const cache = useSelector((state) => state.civitas.teacherAssignmentCache || {});
    const pagesCache = cache.pages || {};
    const detailsCache = cache.details || {};
    const summary = cache.summary;
    const teacherOptions = cache.teacherOptions || [];
    const { isLocked, runLocked } = useActionLock();

    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [isTableLoading, setIsTableLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [matchedCount, setMatchedCount] = useState(0);
    const [isPrefillLoading, setIsPrefillLoading] = useState(false);

    const [form, setForm] = useState({
        person_id: '',
        placement_label: 'Lintas Unit Pa/Pi',
        morning_unit: 'Unit SMK Putra',
        morning_time: '07:30 - 09:45 WIB',
        morning_subject: '',
        morning_room: '',
        afternoon_unit: 'Unit SMK Putri',
        afternoon_time: '10:30 - 12:45 WIB',
        afternoon_subject: '',
        afternoon_room: '',
        notes: '',
    });

    const listSeqRef = useRef(0);
    const cacheKey = `p${page}|n${perPage}`;
    const currentPageEntry = pagesCache[cacheKey] || null;
    const assignments = currentPageEntry?.items || [];

    useEffect(() => {
        if (currentPageEntry) {
            setIsTableLoading(false);
            return;
        }

        const controller = new AbortController();
        const seq = ++listSeqRef.current;
        setIsTableLoading(true);

        const params = new URLSearchParams({
            page: String(page),
            per_page: String(clampNumber(perPage, 10, 200, 10)),
        });

        fetch(`/civitas/guru/penugasan/records?${params.toString()}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Gagal memuat data penugasan unit.');
                return res.json();
            })
            .then((json) => {
                if (seq !== listSeqRef.current) return;
                dispatch(
                    setTeacherAssignmentPageCache({
                        cacheKey,
                        items: json.data || [],
                        meta: json.meta,
                        summary: json.summary,
                        teacherOptions: json.teacher_options,
                    }),
                );
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                toast.error(err.message || 'Gagal memuat penugasan unit.');
            })
            .finally(() => {
                if (seq === listSeqRef.current) {
                    setIsTableLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, perPage, cacheKey, currentPageEntry, dispatch]);

    const applyTeacherPrefill = async (personId) => {
        if (!personId) return;
        setIsPrefillLoading(true);
        try {
            const res = await fetch(`/civitas/guru/penugasan/prefill?person_id=${personId}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('Gagal menarik jadwal KBM.');
            const json = await res.json();
            const prefill = json.data || {};
            setMatchedCount(prefill.matched_count || 0);
            setForm((prev) => ({
                ...prev,
                person_id: String(personId),
                placement_label: prefill.placement_label || prev.placement_label,
                morning_unit: prefill.morning_unit || 'Unit SMK Putra',
                morning_time: prefill.morning_time || '07:30 - 09:45 WIB',
                morning_subject: prefill.morning_subject || '',
                morning_room: prefill.morning_room || 'Ruang Teori SMK',
                afternoon_unit: prefill.afternoon_unit || 'Unit SMK Putri',
                afternoon_time: prefill.afternoon_time || '10:30 - 12:45 WIB',
                afternoon_subject: prefill.afternoon_subject || '',
                afternoon_room: prefill.afternoon_room || 'Ruang Teori SMK Putri',
                notes: prefill.matched_count > 0
                    ? `Diambil dari ${prefill.matched_count} jadwal KBM. Tap RFID gerbang dievaluasi terpisah per unit.`
                    : prev.notes,
            }));
        } catch (err) {
            toast.error(err.message || 'Gagal menarik jadwal guru.');
        } finally {
            setIsPrefillLoading(false);
        }
    };

    const loadNotesLazyIfNeeded = async (item) => {
        if (Object.hasOwn(detailsCache, String(item.id))) return;
        try {
            const res = await fetch(`/civitas/guru/penugasan/${item.id}`, { headers: { Accept: 'application/json' } });
            if (!res.ok) return;
            const json = await res.json();
            dispatch(setTeacherAssignmentDetailCache({ id: item.id, detail: json.data }));
        } catch {
            // abaikan kegagalan ringan saat memuat catatan tambahan
        }
    };

    const openCreateModal = () => {
        const defaultTeacherId = teacherOptions[0]?.id ? String(teacherOptions[0].id) : '';
        setShowModal(true);
        if (defaultTeacherId) {
            applyTeacherPrefill(defaultTeacherId);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            if (!form.person_id || !sanitizeText(form.morning_subject, 160)) {
                toast.error('Pilih guru dan pastikan jadwal sesi mengajar terisi.');
                return;
            }

            const payload = {
                person_id: Number(form.person_id),
                placement_label: sanitizeText(form.placement_label, 60),
                morning_unit: sanitizeText(form.morning_unit, 60),
                morning_time: sanitizeText(form.morning_time, 60),
                morning_subject: sanitizeText(form.morning_subject, 160),
                morning_room: sanitizeText(form.morning_room, 100) || 'Ruang Teori SMK',
                afternoon_unit: sanitizeText(form.afternoon_unit, 60) || null,
                afternoon_time: sanitizeText(form.afternoon_time, 60) || null,
                afternoon_subject: sanitizeText(form.afternoon_subject, 160) || null,
                afternoon_room: sanitizeText(form.afternoon_room, 100) || null,
                notes: sanitizeText(form.notes, 400) || null,
            };

            try {
                const res = await fetch('/civitas/guru/penugasan', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify(payload),
                });
                const json = await res.json();
                if (!res.ok) {
                    const firstErr = Object.values(json.errors || {})[0]?.[0];
                    throw new Error(firstErr || json.message || 'Gagal menyimpan penugasan.');
                }

                dispatch(patchTeacherAssignmentAfterMutation({ summary: json.summary, detail: json.detail }));
                toast.success(json.message);
                setShowModal(false);
            } catch (err) {
                toast.error(err.message || 'Gagal menyimpan penugasan unit.');
            }
        });
    };

    const selectOptions = useMemo(
        () => teacherOptions.map((t) => ({ value: String(t.id), label: `${t.full_name} (${t.unit_placement})` })),
        [teacherOptions],
    );

    const showKpiSkeleton = isTableLoading && !summary;

    return (
        <AppLayout
            title="Penugasan Unit & Lokasi"
            breadcrumb={[
                { label: 'Manajemen Guru', href: '/civitas/guru' },
                { label: 'Penugasan Unit & Lokasi' },
            ]}
        >
            <PageHeader
                variant="list"
                title="Penugasan Unit & Lokasi"
                description="Sinkronisasi jadwal mengajar lintas lokasi Putra & Putri beserta aturan tap gerbang guru SMK."
                actions={(
                    <Button variant="primary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
                        Atur Penugasan Unit
                    </Button>
                )}
            />

            {showKpiSkeleton ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[1, 2].map((idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-sm p-4 animate-pulse space-y-2.5">
                            <div className="h-3 w-36 bg-slate-200 rounded-sm" />
                            <div className="h-7 w-16 bg-slate-200 rounded-sm" />
                            <div className="h-3 w-44 bg-slate-100 rounded-sm" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <StatCard
                        title="GURU LINTAS UNIT (PA/PI)"
                        value={summary?.guru_lintas_unit ?? 0}
                        unit="Guru"
                        subtitle="Penugasan Unit SMK Putra & Putri"
                        color="blue"
                        icon={MapPin}
                    />
                    <StatCard
                        title="TOTAL GURU AKTIF"
                        value={summary?.total_guru ?? 0}
                        unit="Guru"
                        subtitle="Evaluasi tap per lokasi unit SMK"
                        color="emerald"
                        icon={UserCheck}
                    />
                </div>
            )}

            {isTableLoading && !currentPageEntry ? (
                <div className="space-y-4 animate-pulse">
                    {[1, 2].map((idx) => (
                        <div key={idx} className="bg-white rounded-sm border border-slate-200 h-36" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {assignments.map((item) => {
                        const lazyDetail = detailsCache[String(item.id)];
                        return (
                            <div key={item.id} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-3 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                                    <h3 className="font-bold text-slate-900 text-sm">{item.teacher_name}</h3>
                                    <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[11px]">
                                            Penempatan: {item.placement_label}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => loadNotesLazyIfNeeded(item)}
                                            className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                                        >
                                            {lazyDetail ? 'Catatan Aturan' : 'Lihat Aturan Tap'}
                                        </button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div className="p-3 rounded bg-slate-50 border border-slate-200/80">
                                        <p className="font-bold text-emerald-700">{item.morning_slot?.campus} ({item.morning_slot?.time})</p>
                                        <p className="font-semibold text-slate-800 mt-1">{item.morning_slot?.subject}</p>
                                        <p className="text-slate-500 mt-0.5">{item.morning_slot?.room}</p>
                                    </div>
                                    <div className="p-3 rounded bg-slate-50 border border-slate-200/80">
                                        <p className="font-bold text-purple-700">{item.afternoon_slot?.campus || '-'} ({item.afternoon_slot?.time || '-'})</p>
                                        <p className="font-semibold text-slate-800 mt-1">{item.afternoon_slot?.subject || 'Tidak ada sesi lanjutan'}</p>
                                        <p className="text-slate-500 mt-0.5">{item.afternoon_slot?.room || '-'}</p>
                                    </div>
                                </div>
                                {lazyDetail?.notes ? (
                                    <p className="text-[11px] text-slate-600 bg-emerald-50/50 border border-emerald-100 rounded px-3 py-1.5">{lazyDetail.notes}</p>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            )}

            <Modal
                open={showModal}
                onClose={() => setShowModal(false)}
                title="Atur Penugasan Unit & Lokasi SMK"
                subtitle="Pilih guru untuk menarik slot dari Jadwal Pelajaran secara otomatis."
                maxWidth="max-w-2xl"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Pilih Guru (Tarik Jadwal)"
                            required
                            value={form.person_id}
                            onChange={(e) => applyTeacherPrefill(e.target.value)}
                            options={selectOptions}
                        />
                        <Select
                            label="Penempatan Lokasi"
                            value={form.placement_label}
                            onChange={(e) => setForm((p) => ({ ...p, placement_label: e.target.value }))}
                            options={[
                                { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                { value: 'Lintas Unit Pa/Pi', label: 'Putra & Putri (Lintas Lokasi)' },
                            ]}
                        />
                    </div>

                    <div className="p-2.5 rounded-sm border border-emerald-200/80 bg-emerald-50/70 text-[11px] text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                            <CalendarClock className="w-4 h-4 text-emerald-700 shrink-0" />
                            <span>
                                {isPrefillLoading
                                    ? 'Menarik jadwal KBM guru...'
                                    : matchedCount > 0
                                        ? `Terdeteksi ${matchedCount} slot dari Jadwal Pelajaran untuk aturan tap gerbang.`
                                        : 'Guru ini belum memiliki slot jadwal tetap — silakan lengkapi penempatan manual.'}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => applyTeacherPrefill(form.person_id)}
                            disabled={!form.person_id || isPrefillLoading}
                            className="shrink-0 px-2.5 py-1 rounded-sm bg-white border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-100/70 transition-colors disabled:opacity-50"
                        >
                            Tarik Ulang Jadwal
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm space-y-2.5">
                            <p className="font-bold text-emerald-700 text-xs">Slot Mengajar Sesi 1 (Pagi)</p>
                            <Select
                                label="Lokasi Unit Sesi 1"
                                value={form.morning_unit}
                                onChange={(e) => setForm((p) => ({ ...p, morning_unit: e.target.value }))}
                                options={[
                                    { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                    { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                ]}
                            />
                            <Input label="Jam / Hari" value={form.morning_time} onChange={(e) => setForm((p) => ({ ...p, morning_time: e.target.value }))} />
                            <Input label="Mapel & Rombel" required value={form.morning_subject} onChange={(e) => setForm((p) => ({ ...p, morning_subject: e.target.value }))} />
                            <Input label="Ruangan / Lab" value={form.morning_room} onChange={(e) => setForm((p) => ({ ...p, morning_room: e.target.value }))} />
                        </div>

                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm space-y-2.5">
                            <p className="font-bold text-purple-700 text-xs">Slot Mengajar Sesi 2 (Siang)</p>
                            <Select
                                label="Lokasi Unit Sesi 2"
                                value={form.afternoon_unit}
                                onChange={(e) => setForm((p) => ({ ...p, afternoon_unit: e.target.value }))}
                                options={[
                                    { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                    { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                ]}
                            />
                            <Input label="Jam / Hari" value={form.afternoon_time} onChange={(e) => setForm((p) => ({ ...p, afternoon_time: e.target.value }))} />
                            <Input label="Mapel & Rombel" value={form.afternoon_subject} onChange={(e) => setForm((p) => ({ ...p, afternoon_subject: e.target.value }))} />
                            <Input label="Ruangan / Lab" value={form.afternoon_room} onChange={(e) => setForm((p) => ({ ...p, afternoon_room: e.target.value }))} />
                        </div>
                    </div>

                    <Textarea
                        label="Catatan Aturan Tap Gerbang"
                        rows={2}
                        value={form.notes}
                        onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    />

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Batal</Button>
                        <Button type="submit" variant="primary" size="sm" loading={isLocked}>Simpan Penugasan Unit</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
