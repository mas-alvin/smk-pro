import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { MapPin, Plus, UserCheck } from 'lucide-react';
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

const INITIAL_ASSIGNMENT = {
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
};

export default function CivitasGuruPenugasan() {
    const dispatch = useDispatch();
    const { stats, teacherAssignments: assignments, teachers } = useSelector((state) => state.civitas);
    const { runLocked } = useActionLock();

    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(INITIAL_ASSIGNMENT);

    const teacherOptions = useMemo(
        () => teachers.map((t) => ({ value: t.name, label: `${t.name} (${t.homebase})` })),
        [teachers],
    );

    const openCreateModal = () => {
        setForm({
            ...INITIAL_ASSIGNMENT,
            teacher: teachers[0]?.name || '',
            homebase: teachers[0]?.homebase || 'Unit SMK Putra',
        });
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runLocked(async () => {
            const safeTeacher = sanitizeText(form.teacher, { maxLength: 120 });
            const safeMorningSubject = sanitizeText(form.morningSubject, { maxLength: 120 });
            const safeAfternoonSubject = sanitizeText(form.afternoonSubject, { maxLength: 120 });

            if (!safeTeacher || !safeMorningSubject || !safeAfternoonSubject) {
                toast.error('Nama guru serta jadwal sesi pagi dan siang wajib diisi.');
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
                        subject: safeAfternoonSubject,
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
                description="Jadwal transit dan tap gerbang terpisah bagi guru SMK yang mengajar di Unit SMK Putra dan Unit SMK Putri."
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
                                Homebase: {item.homebase}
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
                subtitle="Penugasan jadwal mengajar lintas gedung Unit SMK Putra dan Unit SMK Putri."
                maxWidth="max-w-2xl"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Select
                            label="Pilih Guru"
                            required
                            value={form.teacher}
                            onChange={(e) => {
                                const selected = teachers.find((t) => t.name === e.target.value);
                                setForm((p) => ({
                                    ...p,
                                    teacher: e.target.value,
                                    homebase: selected?.homebase || p.homebase,
                                }));
                            }}
                            options={teacherOptions}
                        />
                        <Select
                            label="Homebase Utama"
                            value={form.homebase}
                            onChange={(e) => setForm((p) => ({ ...p, homebase: e.target.value }))}
                            options={[
                                { value: 'Unit SMK Putra', label: 'Unit SMK Putra' },
                                { value: 'Unit SMK Putri', label: 'Unit SMK Putri' },
                                { value: 'Lintas Unit Pa/Pi', label: 'Lintas Unit Pa/Pi' },
                            ]}
                        />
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
                            <p className="font-bold text-purple-700 text-xs">Slot Mengajar Sesi 2 (Siang)</p>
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
                                required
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
