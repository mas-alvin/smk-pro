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
    achievementCategories: [
        {
            id: 'ACH-CAT-01',
            name: 'Juara Lomba Kompetensi (LKS / Olimpiade)',
            level: 'Provinsi / Nasional',
            default_points: 50,
            description: 'Peringkat 1-3 kompetisi resmi kejuruan maupun akademik tingkat provinsi atau nasional.',
        },
        {
            id: 'ACH-CAT-02',
            name: "Tahfidz & Sertifikasi Al-Qur'an",
            level: 'Lembaga',
            default_points: 40,
            description: "Capaian tasmi' hafalan minimal 3-5 juz atau sertifikat kelulusan kitab.",
        },
        {
            id: 'ACH-CAT-03',
            name: 'Kehadiran Sempurna (100% Semester)',
            level: 'Sekolah',
            default_points: 30,
            description: 'Siswa tanpa catatan terlambat maupun alpa sepanjang satu semester aktif.',
        },
        {
            id: 'ACH-CAT-04',
            name: 'Pengurus Inti OSIS / Proyek Inovasi',
            level: 'Sekolah',
            default_points: 25,
            description: 'Kontribusi aktif sebagai pengurus inti organisasi atau karya produk kreatif.',
        },
    ],
    violationCategories: [
        {
            id: 'VIO-CAT-01',
            name: 'Terlambat Tap Gerbang (> 15 Menit)',
            severity: 'Ringan',
            default_points: 10,
            default_sanction: 'Teguran lisan & piket kebersihan teras kelas',
        },
        {
            id: 'VIO-CAT-02',
            name: 'Alpa Mata Pelajaran / Meninggalkan KBM',
            severity: 'Sedang',
            default_points: 15,
            default_sanction: 'Pembinaan guru piket & tugas rangkuman materi',
        },
        {
            id: 'VIO-CAT-03',
            name: 'Terlambat Kembali / Pelanggaran Tata Tertib',
            severity: 'Sedang',
            default_points: 25,
            default_sanction: 'Pembinaan BK & surat pernyataan kedisiplinan',
        },
        {
            id: 'VIO-CAT-04',
            name: 'Membawa Barang Terlarang / Gawai Tanpa Izin',
            severity: 'Berat',
            default_points: 35,
            default_sanction: 'Penyitaan sementara & pemanggilan orang tua / wali',
        },
    ],
    pointRecords: [
        {
            id: 'PNT-001',
            student_name: 'Muhammad Zaky Al-Faruq',
            class_name: 'XII RPL 1',
            campus: 'Putra',
            kind: 'PRESTASI',
            category_name: 'Juara Lomba Kompetensi (LKS / Olimpiade)',
            title: 'Juara 1 LKS SMK Provinsi Jatim (Web Technologies)',
            points: 50,
            handler: 'Ahmad Fauzi, S.Kom',
            sanction: '-',
            status: 'Terverifikasi',
            date: '01 Des 2026',
        },
        {
            id: 'PNT-002',
            student_name: 'Siti Nurhaliza',
            class_name: 'XI TB 1',
            campus: 'Putri',
            kind: 'PRESTASI',
            category_name: "Tahfidz & Sertifikasi Al-Qur'an",
            title: "Tasmi' Hafalan Al-Qur'an 5 Juz",
            points: 40,
            handler: 'Ustadzah Aminah',
            sanction: '-',
            status: 'Terverifikasi',
            date: '29 Nov 2026',
        },
        {
            id: 'PNT-003',
            student_name: 'Ahmad Raziqin',
            class_name: 'X RPL 1',
            campus: 'Putra',
            kind: 'PELANGGARAN',
            category_name: 'Terlambat Kembali / Pelanggaran Tata Tertib',
            title: 'Terlambat masuk halaqah pagi & melanggar tata tertib seragam',
            points: 25,
            handler: 'Ust. Fikri Hasan (BK)',
            sanction: 'Pembinaan BK & surat pernyataan kedisiplinan',
            status: 'Dalam Pembinaan',
            date: '28 Nov 2026',
        },
        {
            id: 'PNT-004',
            student_name: 'Faris Dimas Hidayatullah',
            class_name: 'XI TKJ 1',
            campus: 'Putra',
            kind: 'PELANGGARAN',
            category_name: 'Terlambat Tap Gerbang (> 15 Menit)',
            title: 'Terlambat Tap Gerbang Pagi > 15 Menit (Tanpa Piket)',
            points: 10,
            handler: 'Petugas Piket Pagi',
            sanction: 'Piket kebersihan area perpustakaan',
            status: 'Selesai Dibina',
            date: '27 Nov 2026',
        },
        {
            id: 'PNT-005',
            student_name: 'Randi Pangalila Putra',
            class_name: 'XII RPL 1',
            campus: 'Putra',
            kind: 'PRESTASI',
            category_name: 'Kehadiran Sempurna (100% Semester)',
            title: 'Siswa Teladan Kehadiran Penuh 1 Semester (100%)',
            points: 30,
            handler: 'Wali Kelas XII RPL 1',
            sanction: '-',
            status: 'Terverifikasi',
            date: '25 Nov 2026',
        },
        {
            id: 'PNT-006',
            student_name: 'Bagus Setiawan',
            class_name: 'XII TKJ 2',
            campus: 'Putra',
            kind: 'PELANGGARAN',
            category_name: 'Alpa Mata Pelajaran / Meninggalkan KBM',
            title: 'Tidak Hadir Pelajaran (Alpa Mapel Produktif 2 Sesi)',
            points: 15,
            handler: 'Budi Santoso, S.T',
            sanction: 'Tugas rangkuman & pembinaan wali kelas',
            status: 'Dalam Pembinaan',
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
        removePointRecord(state, action) {
            state.pointRecords = state.pointRecords.filter((item) => item.id !== action.payload);
        },
        toggleViolationStatus(state, action) {
            state.pointRecords = state.pointRecords.map((item) =>
                item.id === action.payload
                    ? {
                        ...item,
                        status: item.status === 'Selesai Dibina' ? 'Dalam Pembinaan' : 'Selesai Dibina',
                    }
                    : item,
            );
        },
        addAchievementCategory(state, action) {
            state.achievementCategories.unshift(action.payload);
        },
        removeAchievementCategory(state, action) {
            state.achievementCategories = state.achievementCategories.filter((c) => c.id !== action.payload);
        },
        addViolationCategory(state, action) {
            state.violationCategories.unshift(action.payload);
        },
        removeViolationCategory(state, action) {
            state.violationCategories = state.violationCategories.filter((c) => c.id !== action.payload);
        },
    },
});

export const {
    addCalendarEvent,
    removeCalendarEvent,
    addPointRecord,
    removePointRecord,
    toggleViolationStatus,
    addAchievementCategory,
    removeAchievementCategory,
    addViolationCategory,
    removeViolationCategory,
} = academicSlice.actions;
export default academicSlice.reducer;
