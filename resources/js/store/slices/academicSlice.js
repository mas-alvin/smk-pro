import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    academicStats: {
        total_classes: 18,
        total_subjects: 34,
        active_teachers: 28,
        weekly_schedules: 72,
    },
    academicYears: [
        {
            id: 'TA-2026-1',
            year: '2026/2027',
            semester: 'Ganjil',
            start_date: '13 Jul 2026',
            end_date: '19 Des 2026',
            classes_count: 18,
            students_count: 542,
            status: 'Aktif',
        },
        {
            id: 'TA-2026-2',
            year: '2026/2027',
            semester: 'Genap',
            start_date: '04 Jan 2027',
            end_date: '19 Jun 2027',
            classes_count: 18,
            students_count: 542,
            status: 'Terjadwal',
        },
        {
            id: 'TA-2025-2',
            year: '2025/2026',
            semester: 'Genap',
            start_date: '05 Jan 2026',
            end_date: '20 Jun 2026',
            classes_count: 17,
            students_count: 518,
            status: 'Arsip',
        },
    ],
    majors: [
        {
            id: 'JUR-RPL',
            code: 'RPL',
            name: 'Rekayasa Perangkat Lunak',
            field: 'Teknologi Informasi & Komunikasi',
            head: 'Ahmad Fauzi, S.Kom., M.T.',
            accreditation: 'A (Unggul)',
            rombels: 6,
            students: 174,
            quota: 72,
            status: 'Aktif',
        },
        {
            id: 'JUR-TKJ',
            code: 'TKJ',
            name: 'Teknik Komputer & Jaringan',
            field: 'Teknologi Informasi & Komunikasi',
            head: 'Budi Santoso, S.T.',
            accreditation: 'A (Unggul)',
            rombels: 5,
            students: 148,
            quota: 72,
            status: 'Aktif',
        },
        {
            id: 'JUR-TB',
            code: 'TB',
            name: 'Tata Busana & Kriya Tekstil',
            field: 'Seni & Ekonomi Kreatif',
            head: 'Dewi Sartika, S.Sn.',
            accreditation: 'A',
            rombels: 4,
            students: 112,
            quota: 64,
            status: 'Aktif',
        },
        {
            id: 'JUR-DKV',
            code: 'DKV',
            name: 'Desain Komunikasi Visual',
            field: 'Teknologi & Desain Grafis',
            head: 'Siti Aminah, M.Kom.',
            accreditation: 'B+',
            rombels: 2,
            students: 60,
            quota: 36,
            status: 'Aktif',
        },
        {
            id: 'JUR-AKL',
            code: 'AKL',
            name: 'Akuntansi & Keuangan Lembaga',
            field: 'Bisnis & Manajemen',
            head: 'Hendra Wijaya, S.Pd.',
            accreditation: 'A',
            rombels: 1,
            students: 48,
            quota: 36,
            status: 'Aktif',
        },
    ],
    classes: [
        { code: 'X-RPL-1', name: 'X RPL 1', campus: 'Putra', homeroom: 'Danang Prasetyo, M.Pd', students_count: 32 },
        { code: 'X-TKJ-1', name: 'X TKJ 1', campus: 'Putra', homeroom: 'Wahyu Hidayat, S.Kom', students_count: 30 },
        { code: 'XI-RPL-1', name: 'XI RPL 1', campus: 'Putra', homeroom: 'Siti Aminah, M.Kom', students_count: 30 },
        { code: 'XI-TKJ-2', name: 'XI TKJ 2', campus: 'Putra', homeroom: 'Budi Santoso, S.T', students_count: 28 },
        { code: 'XII-RPL-1', name: 'XII RPL 1', campus: 'Putra', homeroom: 'Ahmad Fauzi, S.Kom', students_count: 32 },
        { code: 'X-TB-1', name: 'X Tata Busana 1', campus: 'Putri', homeroom: 'Nur Lailatul, S.Pd', students_count: 26 },
        { code: 'XI-TB-1', name: 'XI Tata Busana 1', campus: 'Putri', homeroom: 'Fatimah Zahra, M.Pd', students_count: 25 },
    ],
    subjects: [
        { code: 'RPL-301', name: 'Pemrograman Web & Perangkat Bergerak', type: 'Kejuruan Produktif', hours: 6, lead_teacher: 'Ahmad Fauzi, S.Kom' },
        { code: 'RPL-202', name: 'Basis Data & Pemodelan SQL', type: 'Kejuruan Produktif', hours: 4, lead_teacher: 'Siti Aminah, M.Kom' },
        { code: 'TKJ-204', name: 'Administrasi Sistem Jaringan', type: 'Kejuruan Produktif', hours: 6, lead_teacher: 'Budi Santoso, S.T' },
        { code: 'TB-103', name: 'Desain Busana & Kriya Tekstil', type: 'Kejuruan Produktif', hours: 6, lead_teacher: 'Nur Lailatul, S.Pd' },
        { code: 'UMUM-01', name: 'Bahasa Indonesia & Literasi Teknis', type: 'Muatan Nasional', hours: 3, lead_teacher: 'Sri Wahyuni, S.Pd' },
        { code: 'UMUM-02', name: 'Matematika Terapan & Logika Komputasi', type: 'Muatan Nasional', hours: 4, lead_teacher: 'Agus Priyono, M.Si' },
        { code: 'PKK-301', name: 'Proyek Kreatif & Kewirausahaan', type: 'Kejuruan', hours: 5, lead_teacher: 'Hendra Wijaya, S.Pd' },
    ],
    schedules: [
        { id: 'SCH-01', rombel: 'XII RPL 1', unit: 'Unit SMK Putra', day: 'SENIN', jpKey: 'JP1', time: '07:30 - 09:45 WIB', category: 'PRODUKTIF', code: 'RPL-301', subject: 'Pemrograman Web & Mobile', teacher: 'Ahmad Fauzi, S.Kom., M.T.', room: 'Lab Komputer 1', jp: 3 },
        { id: 'SCH-02', rombel: 'XI RPL Putri', unit: 'Unit SMK Putri', day: 'SENIN', jpKey: 'JP3', time: '10:30 - 12:45 WIB', category: 'PRODUKTIF', code: 'RPL-202', subject: 'Basis Data & SQL', teacher: 'Ahmad Fauzi, S.Kom., M.T.', room: 'Lab RPL Putri', jp: 3 },
        { id: 'SCH-03', rombel: 'XI TKJ 2', unit: 'Unit SMK Putra', day: 'SELASA', jpKey: 'JP1', time: '07:30 - 11:00 WIB', category: 'PRODUKTIF', code: 'TKJ-204', subject: 'Administrasi Server Jaringan', teacher: 'Budi Santoso, S.T.', room: 'Lab Jaringan TKJ', jp: 4 },
        { id: 'SCH-04', rombel: 'X TB 1', unit: 'Unit SMK Putri', day: 'RABU', jpKey: 'JP1', time: '07:30 - 09:45 WIB', category: 'ADAPTIF', code: 'ENG-SMK', subject: 'Bahasa Inggris Kejuruan', teacher: 'Siti Nurhaliza, S.Pd.', room: 'Ruang 104 Putri', jp: 2 },
        { id: 'SCH-05', rombel: 'XII TKJ 1', unit: 'Unit SMK Putra', day: 'RABU', jpKey: 'JP3', time: '10:00 - 12:15 WIB', category: 'ADAPTIF', code: 'ENG-SMK', subject: 'Bahasa Inggris Teknik', teacher: 'Siti Nurhaliza, S.Pd.', room: 'Ruang 202 Putra', jp: 2 },
        { id: 'SCH-06', rombel: 'X TB 1', unit: 'Unit SMK Putri', day: 'KAMIS', jpKey: 'JP1', time: '07:30 - 10:30 WIB', category: 'PRODUKTIF', code: 'TB-103', subject: 'Desain Busana & Pola Digital', teacher: 'Dewi Sartika, S.Sn.', room: 'Studio Tata Busana Putri', jp: 4 },
        { id: 'SCH-07', rombel: 'X TKJ 1', unit: 'Unit SMK Putra', day: 'SENIN', jpKey: 'JP1', time: '07:15 - 08:45 WIB', category: 'NORMATIF', code: 'PAI-SMK', subject: 'Pendidikan Agama & Budi Pekerti', teacher: 'Drs. H. Moh. Hasan Basri, M.Pd.I.', room: 'Ruang Teori 105 Putra', jp: 2 },
        { id: 'SCH-08', rombel: 'XI TB 1', unit: 'Unit SMK Putri', day: 'SENIN', jpKey: 'JP3', time: '10:15 - 11:45 WIB', category: 'NORMATIF', code: 'PAI-SMK', subject: 'Pendidikan Agama & Budi Pekerti', teacher: 'Drs. H. Moh. Hasan Basri, M.Pd.I.', room: 'Ruang Teori 204 Putri', jp: 2 },
        { id: 'SCH-09', rombel: 'X RPL 1', unit: 'Unit SMK Putra', day: 'SABTU', jpKey: 'JP2', time: '08:40 - 09:50 WIB', category: 'PRODUKTIF', code: 'RPL-202', subject: 'Basis Data & SQL Modern', teacher: 'Siti Aminah, M.Kom.', room: 'Ruang Teori X RPL', jp: 2 },
    ],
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
            target_label: 'Rombel: XI TB 1 (Unit SMK Putri)',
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
        addAcademicYear(state, action) {
            state.academicYears.unshift(action.payload);
        },
        activateAcademicYear(state, action) {
            const targetId = action.payload;
            state.academicYears = state.academicYears.map((y) => ({
                ...y,
                status: y.id === targetId ? 'Aktif' : y.status === 'Aktif' ? 'Arsip' : y.status,
            }));
        },
        addMajor(state, action) {
            state.majors.unshift(action.payload);
        },
        updateMajor(state, action) {
            const { id, changes } = action.payload;
            state.majors = state.majors.map((m) => (m.id === id ? { ...m, ...changes } : m));
        },
        removeMajor(state, action) {
            state.majors = state.majors.filter((m) => m.id !== action.payload);
        },
        addRombel(state, action) {
            state.classes.unshift(action.payload);
            state.academicStats.total_classes += 1;
        },
        addSubject(state, action) {
            state.subjects.unshift(action.payload);
            state.academicStats.total_subjects += 1;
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
    addAcademicYear,
    activateAcademicYear,
    addMajor,
    updateMajor,
    removeMajor,
    addRombel,
    addSubject,
} = academicSlice.actions;
export default academicSlice.reducer;
