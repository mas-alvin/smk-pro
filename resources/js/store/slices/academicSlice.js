import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    calendarEvents: [
        {
            id: 'EVT-01',
            title: 'Praktik Kerja Lapangan (PKL / Magang) Industri TI',
            start_date: '2026-12-01',
            end_date: '2027-02-28',
            category: 'PKL',
            category_label: 'PKL / Magang',
            scope_type: 'JURUSAN',
            target_label: 'Jurusan: XII RPL & XII TKJ',
            impact: 'Bebas Tap Gerbang (Otomatis PKL/Magang)',
        },
        {
            id: 'EVT-02',
            title: 'Magang Konveksi & Garmen Gelombang 1',
            start_date: '2026-12-07',
            end_date: '2027-01-31',
            category: 'PKL',
            category_label: 'PKL / Magang',
            scope_type: 'ROMBEL',
            target_label: 'Rombel: XI TB 1 (Kampus Putri)',
            impact: 'Bebas Tap Gerbang (Khusus Rombel Terpilih)',
        },
        {
            id: 'EVT-03',
            title: 'Asesmen Sumatif Akhir Semester (UAS) Ganjil',
            start_date: '2026-12-01',
            end_date: '2026-12-10',
            category: 'EXAM',
            category_label: 'Ujian / Asesmen',
            scope_type: 'ALL',
            target_label: 'Semua Kelas & Jurusan',
            impact: 'Hari Efektif Ujian (Wajib Tap RFID Pagi)',
        },
        {
            id: 'EVT-04',
            title: 'Pekan Lomba Kompetensi Siswa (LKS) & Kunjungan Industri',
            start_date: '2026-10-20',
            end_date: '2026-10-24',
            category: 'EVENT',
            category_label: 'Kegiatan Sekolah',
            scope_type: 'TINGKAT',
            target_label: 'Seluruh Tingkat Kelas XI',
            impact: 'Dispensasi KBM Siswa Kelas XI',
        },
        {
            id: 'EVT-05',
            title: 'Libur Nasional & Cuti Bersama Semester Ganjil',
            start_date: '2026-12-25',
            end_date: '2027-01-02',
            category: 'HOLIDAY',
            category_label: 'Libur Sekolah',
            scope_type: 'ALL',
            target_label: 'Semua Kelas & Jurusan',
            impact: 'Libur (Bebas Alpa Otomatis)',
        },
        {
            id: 'EVT-06',
            title: 'Pembagian Rapor Semester Ganjil',
            start_date: '2026-12-18',
            end_date: '2026-12-18',
            category: 'EVENT',
            category_label: 'Kegiatan Sekolah',
            scope_type: 'ALL',
            target_label: 'Semua Kelas & Jurusan',
            impact: 'Penutupan Rekap Kehadiran Mapel',
        },
    ],
    pointRecords: [
        {
            id: 'PNT-001',
            student_name: 'Muhammad Zaky Al-Faruq',
            class_name: 'XII RPL 1',
            campus: 'Putra',
            kind: 'PRESTASI',
            title: 'Juara 1 LKS SMK Provinsi Jatim (Web Technologies)',
            points: 50,
            handler: 'Ahmad Fauzi, S.Kom',
            date: '01 Des 2026',
        },
        {
            id: 'PNT-002',
            student_name: 'Siti Nurhaliza',
            class_name: 'XI TB 1',
            campus: 'Putri',
            kind: 'PRESTASI',
            title: "Tasmi' Hafalan Al-Qur'an 5 Juz (Asrama Putri)",
            points: 40,
            handler: 'Ustadzah Aminah',
            date: '29 Nov 2026',
        },
        {
            id: 'PNT-003',
            student_name: 'Ahmad Raziqin',
            class_name: 'X RPL 1',
            campus: 'Putra',
            kind: 'PELANGGARAN',
            title: 'Terlambat Kembali Jam Malam Kos (22:15 WIB)',
            points: 25,
            handler: 'Ust. Fikri Hasan (BK)',
            date: '28 Nov 2026',
        },
        {
            id: 'PNT-004',
            student_name: 'Faris Dimas Hidayatullah',
            class_name: 'XI TKJ 1',
            campus: 'Putra',
            kind: 'PELANGGARAN',
            title: 'Terlambat Tap Gerbang Pagi > 15 Menit (Tanpa Piket)',
            points: 10,
            handler: 'Petugas Piket Pagi',
            date: '27 Nov 2026',
        },
        {
            id: 'PNT-005',
            student_name: 'Randi Pangalila Putra',
            class_name: 'XII RPL 1',
            campus: 'Putra',
            kind: 'PRESTASI',
            title: 'Siswa Teladan Kehadiran Penuh 1 Semester (100%)',
            points: 30,
            handler: 'Wali Kelas XII RPL 1',
            date: '25 Nov 2026',
        },
        {
            id: 'PNT-006',
            student_name: 'Bagus Setiawan',
            class_name: 'XII TKJ 2',
            campus: 'Putra',
            kind: 'PELANGGARAN',
            title: 'Tidak Hadir Pelajaran (Alpa Mapel Produktif 2 Sesi)',
            points: 15,
            handler: 'Budi Santoso, S.T',
            date: '24 Nov 2026',
        },
    ],
};

const academicSlice = createSlice({
    name: 'academic',
    initialState,
    reducers: {
        addCalendarEvent(state, action) {
            state.calendarEvents.unshift(action.payload);
        },
        removeCalendarEvent(state, action) {
            state.calendarEvents = state.calendarEvents.filter((item) => item.id !== action.payload);
        },
        addPointRecord(state, action) {
            state.pointRecords.unshift(action.payload);
        },
    },
});

export const { addCalendarEvent, removeCalendarEvent, addPointRecord } = academicSlice.actions;
export default academicSlice.reducer;
