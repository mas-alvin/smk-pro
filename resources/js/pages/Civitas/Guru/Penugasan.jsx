import React, { useMemo, useState } from 'react';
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
import { addTeacherAssignment } from '../../../store/slices/civitasSlice';
import { sanitizeText, useActionLock } from '../../../utils/security';

function findTeacherSchedulePrefill(teacherName, schedules = []) {
    if (!teacherName) return null;
    const shortKey = String(teacherName).split(',')[0].replace(/^Drs\.\s*|^H\.\s*/i, '').trim().toLowerCase();
    const matched = schedules.filter((s) => {
        const t = String(s.teacher || '').toLowerCase();
        return t === teacherName.toLowerCase() || (shortKey && t.includes(shortKey));
    });

    if (matched.length === 0) return null;

    const putraSlot = matched.find((s) => String(s.unit || '').includes('Putra')) || matched[0];
    const putriSlot = matched.find((s) => String(s.unit || '').includes('Putri')) || matched[1] || matched[0];
    const firstSlot = matched[0];
    const secondSlot = matched.length > 1 ? (putriSlot !== firstSlot ? putriSlot : matched[1]) : null;

    return {
        count: matched.length,
        morningUnit: firstSlot?.unit || putraSlot?.unit || 'Unit SMK Putra',
        morningTime: firstSlot?.time || '07:30 - 09:45 WIB',
        morningSubject: firstSlot ? `${firstSlot.subject} (${firstSlot.rombel})` : '',
        morningRoom: firstSlot?.room || 'Ruang Teori SMK',
        afternoonUnit: secondSlot?.unit || 'Unit SMK Putri',
        afternoonTime: secondSlot?.time || '10:30 - 12:45 WIB',
        afternoonSubject: secondSlot ? `${secondSlot.subject} (${secondSlot.rombel})` : '',
        afternoonRoom: secondSlot?.room || 'Ruang Teori SMK Putri',
    };
}

export default function CivitasGuruPenugasan() {
    const dispatch = useDispatch();
    const { stats, teacherAssignments: assignments, teachers } = useSelector((state) => state.civitas);
    const { schedules = [] } = useSelector((state) => state.academic || {});
    const { runLocked } = useActionLock();

    const [showModal, setShowModal] = useState(false);
    const [matchedCount, setMatchedCount] = useState(0);
    const [form, setForm] = useState({
        teacher: '',
        homebase: 'Unit SMK Putra',
        morningUnit: 'Unit SMK Putra',
        morningTime: '07:30 - 09:45 WIB',
        morningSubject: '',
        morningRoom: '',
        afternoonUnit: 'Unit SMK Putri',
        afternoonTime: '10:30 - 12:45 WIB',
        afternoonSubject: '',
        afternoonRoom: '',
        notes: '',
    });

    const teacherOptions = useMemo(
        () => teachers.map((t) => ({ value: t.name, label: `${t.name} (${t.homebase})` })),
        [teachers],
    );

    const applyTeacherPrefill = (teacherName) => {
        const selectedTeacher = teachers.find((t) => t.name === teacherName);
        const prefill = findTeacherSchedulePrefill(teacherName, schedules);
        setMatchedCount(prefill?.count || 0);
        setForm((prev) => ({
            ...prev,
            teacher: teacherName,
            homebase: selectedTeacher?.homebase || prev.homebase,
            morningUnit: prefill?.morningUnit || 'Unit SMK Putra',
            morningTime: prefill?.morningTime || '07:30 - 09:45 WIB',
            morningSubject: prefill?.morningSubject || (selectedTeacher ? `${selectedTeacher.subject}` : ''),
            morningRoom: prefill?.morningRoom || 'Ruang Teori / Lab SMK',
            afternoonUnit: prefill?.afternoonUnit || 'Unit SMK Putri',
            afternoonTime: prefill?.afternoonTime || '10:30 - 12:45 WIB',
            afternoonSubject: prefill?.afternoonSubject || '',
            afternoonRoom: prefill?.afternoonRoom || 'Ruang Teori / Lab Putri',
            notes: prefill && prefill.count > 1
                ? `Otomatis diambil dari ${prefill.count} jadwal KBM. Tap RFID gerbang dievaluasi terpisah per unit.`
                : prev.notes,
        }));
    };

    const openCreateModal = () => {
        const defaultTeacher = teachers[0]?.name || '';
        applyTeacherPrefill(defaultTeacher);
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const safeTeacher = sanitizeText(form.teacher, { maxLength: 120 });
            const safeMorningSubject = sanitizeText(form.morningSubject, { maxLength: 120 });
            const safeAfternoonSubject = sanitizeText(form.afternoonSubject, { maxLength: 120 });

            if (!safeTeacher || !safeMorningSubject) {
                toast.error('Pilih guru dan pastikan jadwal sesi mengajar terisi.');
                return;
            }

            dispatch(
                addTeacherAssignment({
                    teacher: safeTeacher,
                    homebase: sanitizeText(form.homebase, { maxLength: 60 }),
                    morning_slot: {
                        campus: sanitizeText(form.morningUnit, { maxLength: 60 }),
                        time: sanitizeText(form.morningTime, { maxLength: 40 }),
                        subject: safeMorningSubject,
                        room: sanitizeText(form.morningRoom, { maxLength: 80 }) || 'Ruang Teori SMK',
                    },
                    afternoon_slot: {
                        campus: sanitizeText(form.afternoonUnit, { maxLength: 60 }),
                        time: sanitizeText(form.afternoonTime, { maxLength: 40 }),
                        subject: safeAfternoonSubject || `${safeMorningSubject} (Lanjutan)`,
                        room: sanitizeText(form.afternoonRoom, { maxLength: 80 }) || 'Ruang Teori SMK',
                    },
                    notes:
                        sanitizeText(form.notes, { maxLength: 240 })
                        || 'Evaluasi tap RFID dihitung terpisah antara Unit SMK Putra dan Unit SMK Putri.',
                }),
            );
            toast.success(`Penugasan unit & lokasi untuk "${safeTeacher}" berhasil disimpan.`);
            setShowModal(false);
        });
    };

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard
                    title="GURU LINTAS UNIT (PA/PI)"
                    value={stats.guru_lintas_unit ?? assignments.length}
                    unit="Guru"
                    subtitle="Penugasan Unit SMK Putra & Putri"
                    color="blue"
                    icon={MapPin}
                />
                <StatCard
                    title="TOTAL GURU AKTIF"
                    value={stats.total_guru ?? 48}
                    unit="Guru"
                    subtitle="Evaluasi tap per lokasi unit SMK"
                    color="emerald"
                    icon={UserCheck}
                />
            </div>

            <div className="grid grid-cols-1 gap-4">
                {assignments.map((item) => (
                    <div key={item.teacher} className="bg-white rounded-sm border border-slate-200/90 p-5 shadow-2xs space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                            <h3 className="font-bold text-slate-900 text-sm">{item.teacher}</h3>
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[11px]">
                                Penempatan: {item.homebase}
                            </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="p-3 rounded bg-slate-50 border border-slate-200/80">
                                <p className="font-bold text-emerald-700">{item.morning_slot.campus} ({item.morning_slot.time})</p>
                                <p className="font-semibold text-slate-800 mt-1">{item.morning_slot.subject}</p>
                                <p className="text-slate-500 mt-0.5">{item.morning_slot.room}</p>
                            </div>
                            <div className="p-3 rounded bg-slate-50 border border-slate-200/80">
                                <p className="font-bold text-purple-700">{item.afternoon_slot.campus} ({item.afternoon_slot.time})</p>
                                <p className="font-semibold text-slate-800 mt-1">{item.afternoon_slot.subject}</p>
                                <p className="text-slate-500 mt-0.5">{item.afternoon_slot.room}</p>
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-500">{item.notes}</p>
                    </div>
                ))}
            </div>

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
                            label="Pilih Guru (Auto-Tarik Jadwal)"
                            required
                            value={form.teacher}
                            onChange={(e) => applyTeacherPrefill(e.target.value)}
                            options={teacherOptions}
                        />
                        <Select
                            label="Penempatan Lokasi"
                            value={form.homebase}
                            onChange={(e) => setForm((p) => ({ ...p, homebase: e.target.value }))}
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
                                {matchedCount > 0
                                    ? `Terdeteksi ${matchedCount} slot dari Jadwal Pelajaran. Form di bawah terisi otomatis dan tetap bisa Anda sesuaikan untuk aturan tap gerbang.`
                                    : 'Guru ini belum memiliki slot di Jadwal Pelajaran — silakan lengkapi penempatan manual atau tambahkan jadwal di Kurikulum & KBM.'}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => applyTeacherPrefill(form.teacher)}
                            disabled={!form.teacher}
                            className="shrink-0 px-2.5 py-1 rounded-sm bg-white border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-100/70 transition-colors disabled:opacity-50"
                        >
                            Tarik Ulang Jadwal
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm space-y-2.5">
                            <p className="font-bold text-emerald-700 text-xs">Slot Mengajar Sesi 1 (Pagi)</p>
                            <Select
                                label="Lokasi Unit"
                                value={form.morningUnit}
                                onChange={(e) => setForm((p) => ({ ...p, morningUnit: e.target.value }))}
                                options={[
                                    { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                    { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                ]}
                            />
                            <Input
                                label="Jam KBM"
                                value={form.morningTime}
                                onChange={(e) => setForm((p) => ({ ...p, morningTime: e.target.value }))}
                            />
                            <Input
                                label="Mapel & Rombel"
                                required
                                value={form.morningSubject}
                                onChange={(e) => setForm((p) => ({ ...p, morningSubject: e.target.value }))}
                                placeholder="Pemrograman Web (XII RPL 1)"
                            />
                            <Input
                                label="Ruangan / Lab"
                                value={form.morningRoom}
                                onChange={(e) => setForm((p) => ({ ...p, morningRoom: e.target.value }))}
                                placeholder="Lab Komputer 1"
                            />
                        </div>

                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm space-y-2.5">
                            <p className="font-bold text-purple-700 text-xs">Slot Mengajar Sesi 2 (Siang / Lanjutan)</p>
                            <Select
                                label="Lokasi Unit"
                                value={form.afternoonUnit}
                                onChange={(e) => setForm((p) => ({ ...p, afternoonUnit: e.target.value }))}
                                options={[
                                    { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                    { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                ]}
                            />
                            <Input
                                label="Jam KBM"
                                value={form.afternoonTime}
                                onChange={(e) => setForm((p) => ({ ...p, afternoonTime: e.target.value }))}
                            />
                            <Input
                                label="Mapel & Rombel"
                                value={form.afternoonSubject}
                                onChange={(e) => setForm((p) => ({ ...p, afternoonSubject: e.target.value }))}
                                placeholder="Basis Data & SQL (XI RPL Putri)"
                            />
                            <Input
                                label="Ruangan / Lab"
                                value={form.afternoonRoom}
                                onChange={(e) => setForm((p) => ({ ...p, afternoonRoom: e.target.value }))}
                                placeholder="Lab RPL Putri"
                            />
                        </div>
                    </div>

                    <Textarea
                        label="Aturan Tap Gerbang & Dispensasi Transit"
                        rows={2}
                        value={form.notes}
                        onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                        placeholder="Contoh: Wajib tap RFID di Gate SMK Putra (pagi) dan Gate SMK Putri (siang) dengan dispensasi transit 15 menit."
                    />

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" size="sm">
                            Simpan Penugasan Unit
                        </Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
