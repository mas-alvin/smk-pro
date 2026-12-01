import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    scheduleRule: {
        minCheckIn: '06:30',
        onTimeEnd: '07:00',
        maxCheckIn: '07:30',
        minCheckOut: '15:00',
        maxCheckOut: '17:30',
        nightCurfew: '21:00',
    },
    autoRules: [
        {
            id: 'AUTO-01',
            student_name: 'Faris Dimas Hidayatullah',
            student_meta: 'NIS 2024005 • XI TKJ 1 • Anak Kos',
            activity: 'Piket Dapur Pesantren (Sesi Masak Pagi)',
            days: ['Senin', 'Kamis'],
            start_date: '2026-12-01',
            end_date: '2026-12-31',
            is_forever: false,
            status_effect: 'Hadir Otomatis (Bebas Telat Pagi)',
            active: true,
        },
        {
            id: 'AUTO-02',
            student_name: 'Muhammad Ilham',
            student_meta: 'NIS 20260102 • X TKJ 1 • Asrama',
            activity: 'Piket Dapur & Distribusi Sarapan Santri',
            days: ['Selasa', 'Jumat'],
            start_date: '',
            end_date: '',
            is_forever: true,
            status_effect: 'Hadir Otomatis (07:00 WIB)',
            active: true,
        },
        {
            id: 'AUTO-03',
            student_name: 'Salsa Bila Ramadhani',
            student_meta: 'NIS 2024002 • XI TKJ 2 • Asrama Putri',
            activity: 'Piket Kebersihan Masjid & Aula Putri',
            days: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
            start_date: '',
            end_date: '',
            is_forever: true,
            status_effect: 'Dispensasi Piket Pesantren (06:30–07:45)',
            active: true,
        },
        {
            id: 'AUTO-04',
            student_name: 'Ahmad Raziqin',
            student_meta: 'NIS 2024014 • X RPL 1 • Asrama',
            activity: 'Piket Penerima Tamu Pondok',
            days: ['Rabu', 'Sabtu'],
            start_date: '2026-11-15',
            end_date: '2026-12-20',
            is_forever: false,
            status_effect: 'Hadir Otomatis (Bebas Telat Pagi)',
            active: true,
        },
        {
            id: 'AUTO-05',
            student_name: 'Randi Pangalila Putra',
            student_meta: 'NIS 2024001 • XII RPL 1 • OSIS',
            activity: 'Petugas Persiapan Upacara & Sound System',
            days: ['Senin'],
            start_date: '',
            end_date: '',
            is_forever: true,
            status_effect: 'Hadir Otomatis (Bebas Telat Pagi)',
            active: true,
        },
    ],
    rfidStats: {
        valid: 578,
        students: 536,
        teachers: 42,
        alerts: 19,
    },
    rfidLogs: [
        {
            id: 'TAP-01',
            time: '06:34:12 WIB',
            name: 'Randi Pangalila Putra',
            identity: 'NIS 2024001 • XII RPL 1',
            type: 'SISWA',
            uid: 'RF-8841209A',
            gate: 'GATE-PUTRA-01 (CHECK_IN)',
            status: 'ON_TIME',
            status_label: 'Hadir Tepat Waktu',
            notif: 'WA & App Wali Terkirim + Siap Mapel',
        },
        {
            id: 'TAP-02',
            time: '06:39:45 WIB',
            name: 'Ahmad Fauzi, S.Kom',
            identity: 'NIP 198804152015051001 • Guru RPL',
            type: 'GURU',
            uid: 'RF-1029384F',
            gate: 'GATE-PUTRA-02 (CHECK_IN)',
            status: 'ON_TIME',
            status_label: 'Hadir Guru Tepat Waktu',
            notif: 'Akses Jurnal Mengajar Dibuka',
        },
        {
            id: 'TAP-03',
            time: '06:41:08 WIB',
            name: 'Siti Nurhaliza',
            identity: 'NIS 20260103 • XI TB 1',
            type: 'SISWA',
            uid: 'RF-7731942C',
            gate: 'GATE-PUTRI-01 (CHECK_IN)',
            status: 'ON_TIME',
            status_label: 'Hadir Tepat Waktu',
            notif: 'WA & App Wali Terkirim',
        },
        {
            id: 'TAP-04',
            time: '07:12:20 WIB',
            name: 'Muhammad Ilham',
            identity: 'NIS 20260102 • X TKJ 1',
            type: 'SISWA',
            uid: 'RF-5520194B',
            gate: 'GATE-PUTRA-01 (CHECK_IN)',
            status: 'LATE',
            status_label: 'Terlambat 12 Mnt',
            notif: 'Notifikasi Telat Terkirim ke Wali',
        },
        {
            id: 'TAP-05',
            time: '07:12:24 WIB',
            name: 'Muhammad Ilham',
            identity: 'NIS 20260102 • X TKJ 1',
            type: 'SISWA',
            uid: 'RF-5520194B',
            gate: 'GATE-PUTRA-01 (DUPLIKAT)',
            status: 'REJECTED',
            status_label: 'Ditolak: Debounce 15s',
            notif: 'Tap duplikat < 15 detik diabaikan sistem',
        },
        {
            id: 'TAP-06',
            time: '06:18:00 WIB',
            name: 'Bagus Setiawan',
            identity: 'NIS 20260105 • XII TKJ 2',
            type: 'SISWA',
            uid: 'RF-9910023D',
            gate: 'GATE-PUTRA-01 (EARLY)',
            status: 'REJECTED',
            status_label: 'Ditolak: < 06:30 WIB',
            notif: 'Check-in minimal dibuka pukul 06:30 WIB',
        },
    ],
};

const attendanceSlice = createSlice({
    name: 'attendance',
    initialState,
    reducers: {
        updateScheduleRule(state, action) {
            state.scheduleRule = { ...state.scheduleRule, ...action.payload };
        },
        addAutoRule(state, action) {
            state.autoRules.unshift(action.payload);
        },
        toggleAutoRuleStatus(state, action) {
            const found = state.autoRules.find((r) => r.id === action.payload);
            if (found) found.active = !found.active;
        },
        recordRfidTap(state, action) {
            const log = action.payload;
            state.rfidLogs.unshift(log);
            if (log.status === 'REJECTED') {
                state.rfidStats.alerts += 1;
            } else {
                state.rfidStats.valid += 1;
                if (log.status === 'LATE') state.rfidStats.alerts += 1;
                if (log.type === 'GURU') state.rfidStats.teachers += 1;
                else state.rfidStats.students += 1;
            }
        },
    },
});

export const { updateScheduleRule, addAutoRule, toggleAutoRuleStatus, recordRfidTap } = attendanceSlice.actions;
export default attendanceSlice.reducer;
