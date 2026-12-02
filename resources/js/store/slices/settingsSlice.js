import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    campuses: [
        {
            code: 'UNIT-SMK-PA',
            name: 'Unit Sekolah SMK Putra',
            address: 'Jl. Raya Pegantenan Km. 7, Plakpak, Pegantenan, Pamekasan, Jawa Timur',
            leader: 'K.H. Moh. Hasan Basri, Lc., M.Pd.I.',
            units: 'SMK Kompetensi Keahlian RPL & TKJ Putra',
            students: 312,
            status: 'ACTIVE',
        },
        {
            code: 'UNIT-SMK-PI',
            name: 'Unit Sekolah SMK Putri',
            address: 'Jl. Raya Plakpak Barat No. 12, Pegantenan, Pamekasan, Jawa Timur',
            leader: 'Nyai Hj. Nurul Laili',
            units: 'SMK Kompetensi Keahlian Tata Busana & DKV Putri',
            students: 230,
            status: 'ACTIVE',
        },
    ],
    units: [
        {
            code: 'UNIT-SMK',
            name: "SMK Al-Mujtama' Pro",
            level: 'SMK (Kejuruan Teknologi & Bisnis)',
            npsn: '69981234',
            principal: 'H. Mulyadi, S.E.',
            status: 'ACTIVE',
        },
        {
            code: 'UNIT-SMK-IND',
            name: "Pusat BKK & Teaching Factory SMK",
            level: 'Unit Layanan Industri & Sertifikasi Kejuruan',
            npsn: 'PP-0829103',
            principal: 'K.H. Moh. Hasan Basri, Lc.',
            status: 'ACTIVE',
        },
    ],
    satelliteApps: [
        {
            code: 'smk_attendance',
            name: 'SMK Attendance (RFID Gate & Presensi)',
            client_id: 'smk-gate-att-prod-2026',
            redirect_uri: 'https://attendance.almujtama.sch.id/oauth/callback',
            scope: 'read:people read:cards write:attendance_events',
            status: 'ACTIVE',
            connected_devices: '4 Terminal',
        },
        {
            code: 'smk_akademik',
            name: 'SMK Akademik Core (KBM & Kurikulum)',
            client_id: 'smk-akad-core-prod-2026',
            redirect_uri: 'https://akademik.almujtama.sch.id/oauth/callback',
            scope: 'read:classes read:teachers write:grades',
            status: 'ACTIVE',
            connected_devices: 'Web App',
        },
        {
            code: 'portal_wali_santri',
            name: 'Portal Mobile Wali Santri & Orang Tua',
            client_id: 'portal-wali-mobile-2026',
            redirect_uri: 'https://wali.almujtama.sch.id/auth/sso/callback',
            scope: 'read:student_records read:attendance_summary',
            status: 'ACTIVE',
            connected_devices: 'Mobile App',
        },
        {
            code: 'cbt_exam_center',
            name: 'CBT Exam & Ujian Kejuruan',
            client_id: 'cbt-exam-secure-2026',
            redirect_uri: 'https://cbt.almujtama.sch.id/sso/login',
            scope: 'read:students read:classes',
            status: 'ACTIVE',
            connected_devices: 'Lab Server',
        },
    ],
    systemSettings: {
        app_name: "E-Al-Mujtama' Pro - Sistem Akademik Pusat",
        academic_year: '2026/2027',
        semester: 'Ganjil',
        gate_open_time: '05:30',
        gate_ontime_limit: '06:45',
        gate_tolerance_minutes: 15,
        gate_night_curfew: '21:30',
        tap_debounce_seconds: 10,
        api_rate_limit: '60 req/minute',
        dapodik_sync: 'Otomatis (Pukul 02:00 WIB)',
        backup_retention_days: 30,
    },
};

const settingsSlice = createSlice({
    name: 'settings',
    initialState,
    reducers: {
        updateSystemSettings(state, action) {
            state.systemSettings = { ...state.systemSettings, ...action.payload };
        },
    },
});

export const { updateSystemSettings } = settingsSlice.actions;
export default settingsSlice.reducer;
