import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    academicStats: {
        total_classes: 18,
        total_subjects: 34,
        active_teachers: 28,
        weekly_schedules: 72,
    },
    academicYearCache: {
        pages: {},
        details: {},
        summary: null,
    },
    majorCache: {
        pages: {},
        details: {},
        summary: null,
    },
    subjectCache: {
        pages: {},
        details: {},
        summary: null,
        majorOptions: [],
    },
    classCache: {
        pages: {},
        details: {},
        summary: null,
        academicYearOptions: [],
        majorOptions: [],
    },
    calendarCache: {
        pages: {},
        months: {},
        details: {},
        summary: null,
        majorOptions: [],
        classOptions: [],
    },
    scheduleCache: {
        matrices: {},
        pages: {},
        details: {},
        options: null,
    },
    promotionGraduationCache: {
        candidatesPages: {},
        historyPages: {},
        historyDetails: {},
        summary: null,
        classOptions: [],
        majorOptions: [],
        grade12Ids: [],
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
            id: 'JUR-PPLG',
            code: 'PPLG',
            name: 'Pengembangan Perangkat Lunak dan Gim (Putra & Putri)',
            field: 'Teknologi Informasi & Rekayasa Perangkat Lunak',
            head: 'Ahmad Fauzi, S.Kom., M.T.',
            accreditation: 'A (Unggul)',
            rombels: 6,
            students: 318,
            quota: 120,
            status: 'Aktif',
        },
        {
            id: 'JUR-TBS',
            code: 'TBS',
            name: 'Tata Busana (Khusus Putri)',
            field: 'Seni, Desain Mode & Industri Garmen',
            head: 'Dewi Sartika, S.Sn.',
            accreditation: 'A (Unggul)',
            rombels: 3,
            students: 224,
            quota: 90,
            status: 'Aktif',
        },
    ],
    classes: [
        { code: 'X-PPLG-1', name: 'X PPLG 1', campus: 'Putra', homeroom: 'Danang Prasetyo, M.Pd', students_count: 32 },
        { code: 'XI-PPLG-1', name: 'XI PPLG 1', campus: 'Putra', homeroom: 'Budi Santoso, S.T.', students_count: 30 },
        { code: 'XII-PPLG-1', name: 'XII PPLG 1', campus: 'Putra', homeroom: 'Ahmad Fauzi, S.Kom., M.T.', students_count: 32 },
        { code: 'X-PPLG-2', name: 'X PPLG 2', campus: 'Putri', homeroom: 'Siti Aminah, M.Kom.', students_count: 28 },
        { code: 'XI-PPLG-2', name: 'XI PPLG 2', campus: 'Putri', homeroom: 'Siti Nurhaliza, S.Pd.', students_count: 29 },
        { code: 'XII-PPLG-2', name: 'XII PPLG 2', campus: 'Putri', homeroom: 'Rina Kurniawati, S.Pd.', students_count: 27 },
        { code: 'X-TBS-1', name: 'X TBS 1', campus: 'Putri', homeroom: 'Nur Lailatul, S.Pd.', students_count: 26 },
        { code: 'XI-TBS-1', name: 'XI TBS 1', campus: 'Putri', homeroom: 'Fatimah Zahra, M.Pd.', students_count: 25 },
        { code: 'XII-TBS-1', name: 'XII TBS 1', campus: 'Putri', homeroom: 'Dewi Sartika, S.Sn.', students_count: 28 },
    ],
    subjects: [
        { code: 'PPLG-301', name: 'Pemrograman Web & Perangkat Bergerak', type: 'Kejuruan Produktif', hours: 6, lead_teacher: 'Ahmad Fauzi, S.Kom' },
        { code: 'PPLG-202', name: 'Basis Data, API & Pemodelan Gim', type: 'Kejuruan Produktif', hours: 4, lead_teacher: 'Siti Aminah, M.Kom' },
        { code: 'PPLG-104', name: 'Dasar Pemrograman & Logika Gim', type: 'Kejuruan Produktif', hours: 6, lead_teacher: 'Budi Santoso, S.T' },
        { code: 'TBS-103', name: 'Desain Busana, Pola Digital & Garmen', type: 'Kejuruan Produktif', hours: 6, lead_teacher: 'Dewi Sartika, S.Sn.' },
        { code: 'UMUM-01', name: 'Bahasa Indonesia & Literasi Teknis', type: 'Muatan Nasional', hours: 3, lead_teacher: 'Sri Wahyuni, S.Pd' },
        { code: 'UMUM-02', name: 'Matematika Terapan & Logika Komputasi', type: 'Muatan Nasional', hours: 4, lead_teacher: 'Agus Priyono, M.Si' },
        { code: 'PKK-301', name: 'Proyek Kreatif & Kewirausahaan', type: 'Kejuruan', hours: 5, lead_teacher: 'Hendra Wijaya, S.Pd' },
    ],
    schedules: [
        { id: 'SCH-01', rombel: 'XII PPLG 1', unit: 'Unit SMK Putra', day: 'SENIN', jpKey: 'JP1', time: '07:30 - 09:45 WIB', category: 'PRODUKTIF', code: 'PPLG-301', subject: 'Pemrograman Web & Mobile', teacher: 'Ahmad Fauzi, S.Kom., M.T.', room: 'Lab PPLG Putra 1', jp: 3 },
        { id: 'SCH-02', rombel: 'XI PPLG 2', unit: 'Unit SMK Putri', day: 'SENIN', jpKey: 'JP3', time: '10:30 - 12:45 WIB', category: 'PRODUKTIF', code: 'PPLG-202', subject: 'Basis Data & Gim 2D', teacher: 'Ahmad Fauzi, S.Kom., M.T.', room: 'Lab PPLG Putri', jp: 3 },
        { id: 'SCH-03', rombel: 'XI PPLG 1', unit: 'Unit SMK Putra', day: 'SELASA', jpKey: 'JP1', time: '07:30 - 11:00 WIB', category: 'PRODUKTIF', code: 'PPLG-104', subject: 'Pemrograman Gim & Server', teacher: 'Budi Santoso, S.T.', room: 'Lab PPLG Putra 2', jp: 4 },
        { id: 'SCH-04', rombel: 'X TBS 1', unit: 'Unit SMK Putri', day: 'RABU', jpKey: 'JP1', time: '07:30 - 09:45 WIB', category: 'ADAPTIF', code: 'ENG-SMK', subject: 'Bahasa Inggris Kejuruan', teacher: 'Siti Nurhaliza, S.Pd.', room: 'Ruang 104 Putri', jp: 2 },
        { id: 'SCH-05', rombel: 'XII PPLG 1', unit: 'Unit SMK Putra', day: 'RABU', jpKey: 'JP3', time: '10:00 - 12:15 WIB', category: 'ADAPTIF', code: 'ENG-SMK', subject: 'Bahasa Inggris Teknik', teacher: 'Siti Nurhaliza, S.Pd.', room: 'Ruang 202 Putra', jp: 2 },
        { id: 'SCH-06', rombel: 'X TBS 1', unit: 'Unit SMK Putri', day: 'KAMIS', jpKey: 'JP1', time: '07:30 - 10:30 WIB', category: 'PRODUKTIF', code: 'TBS-103', subject: 'Desain Busana & Pola Digital', teacher: 'Dewi Sartika, S.Sn.', room: 'Studio TBS Putri', jp: 4 },
        { id: 'SCH-07', rombel: 'X PPLG 1', unit: 'Unit SMK Putra', day: 'SENIN', jpKey: 'JP1', time: '07:15 - 08:45 WIB', category: 'NORMATIF', code: 'PAI-SMK', subject: 'Pendidikan Agama & Budi Pekerti', teacher: 'Drs. H. Moh. Hasan Basri, M.Pd.I.', room: 'Ruang Teori 105 Putra', jp: 2 },
        { id: 'SCH-08', rombel: 'XI TBS 1', unit: 'Unit SMK Putri', day: 'SENIN', jpKey: 'JP3', time: '10:15 - 11:45 WIB', category: 'NORMATIF', code: 'PAI-SMK', subject: 'Pendidikan Agama & Budi Pekerti', teacher: 'Drs. H. Moh. Hasan Basri, M.Pd.I.', room: 'Ruang Teori 204 Putri', jp: 2 },
        { id: 'SCH-09', rombel: 'X PPLG 2', unit: 'Unit SMK Putri', day: 'SABTU', jpKey: 'JP2', time: '08:40 - 09:50 WIB', category: 'PRODUKTIF', code: 'PPLG-202', subject: 'Basis Data & UI/UX Modern', teacher: 'Siti Aminah, M.Kom.', room: 'Lab PPLG Putri', jp: 2 },
    ],
    calendarEvents: [
        {
            id: 'EVT-01',
            title: 'Praktik Kerja Lapangan (PKL / Magang) Industri PPLG',
            start_date: '2026-12-01',
            end_date: '2027-02-28',
            category: 'PKL',
            category_label: 'PKL / Magang',
            scope_type: 'JURUSAN',
            target_label: 'Jurusan: XII PPLG (Putra & Putri)',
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
            target_label: 'Rombel: XI TBS 1 (Unit SMK Putri)',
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
            class_name: 'XII PPLG 1',
            campus: 'Putra',
            kind: 'PRESTASI',
            category_name: 'Juara Lomba Kompetensi (LKS / Olimpiade)',
            title: 'Juara 1 LKS SMK Provinsi Jatim (Web & Game Tech)',
            points: 50,
            handler: 'Ahmad Fauzi, S.Kom',
            sanction: '-',
            status: 'Terverifikasi',
            date: '01 Des 2026',
        },
        {
            id: 'PNT-002',
            student_name: 'Aisyah Putri Azzahra',
            class_name: 'XI TBS 1',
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
            class_name: 'X PPLG 1',
            campus: 'Putra',
            kind: 'PELANGGARAN',
            category_name: 'Terlambat Kembali / Pelanggaran Tata Tertib',
            title: 'Terlambat masuk halaqah pagi & melanggar tata tertib seragam',
            points: 25,
            handler: 'Ust. Ilham Wahyudi (BK)',
            sanction: 'Pembinaan BK & surat pernyataan kedisiplinan',
            status: 'Dalam Pembinaan',
            date: '28 Nov 2026',
        },
        {
            id: 'PNT-004',
            student_name: 'Faris Dimas Hidayatullah',
            class_name: 'XI PPLG 1',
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
            class_name: 'XII PPLG 1',
            campus: 'Putra',
            kind: 'PRESTASI',
            category_name: 'Kehadiran Sempurna (100% Semester)',
            title: 'Siswa Teladan Kehadiran Penuh 1 Semester (100%)',
            points: 30,
            handler: 'Wali Kelas XII PPLG 1',
            sanction: '-',
            status: 'Terverifikasi',
            date: '25 Nov 2026',
        },
        {
            id: 'PNT-006',
            student_name: 'Bagus Setiawan',
            class_name: 'XII PPLG 1',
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
        setAcademicYearPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            const mergedItems = items.map((row) => {
                const key = String(row.id);
                if (Object.hasOwn(state.academicYearCache.details, key)) {
                    return { ...row, notes: state.academicYearCache.details[key] };
                }
                return row;
            });
            state.academicYearCache.pages[cacheKey] = {
                items: mergedItems,
                meta,
                cachedAt: Date.now(),
            };
            if (summary) {
                state.academicYearCache.summary = summary;
            }
        },
        setAcademicYearDetailCache(state, action) {
            const { id, notes } = action.payload;
            const key = String(id);
            const normalizedNotes = notes ?? '';
            state.academicYearCache.details[key] = normalizedNotes;

            Object.values(state.academicYearCache.pages).forEach((pageEntry) => {
                pageEntry.items = pageEntry.items.map((row) =>
                    String(row.id) === key ? { ...row, notes: normalizedNotes } : row,
                );
            });
        },
        patchAcademicYearAfterUpdate(state, action) {
            const { item, summary } = action.payload;
            const key = String(item.id);
            const normalizedNotes = item.notes ?? '';
            state.academicYearCache.details[key] = normalizedNotes;

            if (summary) {
                state.academicYearCache.summary = summary;
            }

            Object.keys(state.academicYearCache.pages).forEach((pageKey) => {
                if (!pageKey.startsWith('ALL|')) {
                    delete state.academicYearCache.pages[pageKey];
                    return;
                }
                const pageEntry = state.academicYearCache.pages[pageKey];
                pageEntry.items = pageEntry.items.map((row) => {
                    if (String(row.id) === key) {
                        return { ...row, ...item, notes: normalizedNotes };
                    }
                    if (item.is_active && row.is_active) {
                        return { ...row, is_active: false, status: 'ARCHIVED' };
                    }
                    return row;
                });
            });
        },
        patchAcademicYearAfterActivate(state, action) {
            const { item, summary } = action.payload;
            const key = String(item.id);

            if (summary) {
                state.academicYearCache.summary = summary;
            }

            Object.keys(state.academicYearCache.pages).forEach((pageKey) => {
                if (!pageKey.startsWith('ALL|')) {
                    delete state.academicYearCache.pages[pageKey];
                    return;
                }
                const pageEntry = state.academicYearCache.pages[pageKey];
                pageEntry.items = pageEntry.items.map((row) => {
                    if (String(row.id) === key) {
                        return { ...row, is_active: true, status: 'ACTIVE' };
                    }
                    if (row.is_active) {
                        return { ...row, is_active: false, status: 'ARCHIVED' };
                    }
                    return row;
                });
            });
        },
        patchAcademicYearAfterCreate(state, action) {
            const { item, summary } = action.payload;
            state.academicYearCache.details[String(item.id)] = item.notes ?? '';
            if (summary) {
                state.academicYearCache.summary = summary;
            }
            state.academicYearCache.pages = {};
        },
        patchAcademicYearAfterDelete(state, action) {
            const { deletedId, summary } = action.payload;
            delete state.academicYearCache.details[String(deletedId)];
            if (summary) {
                state.academicYearCache.summary = summary;
            }
            state.academicYearCache.pages = {};
        },
        setMajorPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            const mergedItems = items.map((row) => {
                const key = String(row.id);
                if (Object.hasOwn(state.majorCache.details, key)) {
                    return { ...row, description: state.majorCache.details[key] };
                }
                return row;
            });
            state.majorCache.pages[cacheKey] = {
                items: mergedItems,
                meta,
                cachedAt: Date.now(),
            };
            if (summary) {
                state.majorCache.summary = summary;
            }
        },
        setMajorDetailCache(state, action) {
            const { id, description } = action.payload;
            const key = String(id);
            const normalized = description ?? '';
            state.majorCache.details[key] = normalized;
            Object.values(state.majorCache.pages).forEach((pageEntry) => {
                pageEntry.items = pageEntry.items.map((row) =>
                    String(row.id) === key ? { ...row, description: normalized } : row,
                );
            });
        },
        patchMajorAfterUpdate(state, action) {
            const { item, summary } = action.payload;
            const key = String(item.id);
            const normalized = item.description ?? '';
            state.majorCache.details[key] = normalized;
            if (summary) {
                state.majorCache.summary = summary;
            }
            Object.keys(state.majorCache.pages).forEach((pageKey) => {
                if (!pageKey.startsWith('ALL|ALL|')) {
                    delete state.majorCache.pages[pageKey];
                    return;
                }
                const pageEntry = state.majorCache.pages[pageKey];
                pageEntry.items = pageEntry.items.map((row) =>
                    String(row.id) === key ? { ...row, ...item, description: normalized } : row,
                );
            });
        },
        patchMajorAfterCreate(state, action) {
            const { item, summary } = action.payload;
            state.majorCache.details[String(item.id)] = item.description ?? '';
            if (summary) {
                state.majorCache.summary = summary;
            }
            state.majorCache.pages = {};
        },
        patchMajorAfterDelete(state, action) {
            const { deletedId, summary } = action.payload;
            delete state.majorCache.details[String(deletedId)];
            if (summary) {
                state.majorCache.summary = summary;
            }
            state.majorCache.pages = {};
        },
        setSubjectPageCache(state, action) {
            const { cacheKey, items, meta, summary, majorOptions } = action.payload;
            const mergedItems = items.map((row) => {
                const key = String(row.id);
                if (Object.hasOwn(state.subjectCache.details, key)) {
                    return { ...row, description: state.subjectCache.details[key] };
                }
                return row;
            });
            state.subjectCache.pages[cacheKey] = {
                items: mergedItems,
                meta,
                cachedAt: Date.now(),
            };
            if (summary) {
                state.subjectCache.summary = summary;
            }
            if (Array.isArray(majorOptions)) {
                state.subjectCache.majorOptions = majorOptions;
            }
        },
        setSubjectDetailCache(state, action) {
            const { id, description } = action.payload;
            const key = String(id);
            const normalized = description ?? '';
            state.subjectCache.details[key] = normalized;
            Object.values(state.subjectCache.pages).forEach((pageEntry) => {
                pageEntry.items = pageEntry.items.map((row) =>
                    String(row.id) === key ? { ...row, description: normalized } : row,
                );
            });
        },
        patchSubjectAfterUpdate(state, action) {
            const { item, summary } = action.payload;
            const key = String(item.id);
            const normalized = item.description ?? '';
            state.subjectCache.details[key] = normalized;
            if (summary) {
                state.subjectCache.summary = summary;
            }
            Object.keys(state.subjectCache.pages).forEach((pageKey) => {
                if (!pageKey.startsWith('ALL|')) {
                    delete state.subjectCache.pages[pageKey];
                    return;
                }
                const pageEntry = state.subjectCache.pages[pageKey];
                pageEntry.items = pageEntry.items.map((row) =>
                    String(row.id) === key ? { ...row, ...item, description: normalized } : row,
                );
            });
        },
        patchSubjectAfterCreate(state, action) {
            const { item, summary } = action.payload;
            state.subjectCache.details[String(item.id)] = item.description ?? '';
            if (summary) {
                state.subjectCache.summary = summary;
            }
            state.subjectCache.pages = {};
        },
        patchSubjectAfterDelete(state, action) {
            const { deletedId, summary } = action.payload;
            delete state.subjectCache.details[String(deletedId)];
            if (summary) {
                state.subjectCache.summary = summary;
            }
            state.subjectCache.pages = {};
        },
        setClassPageCache(state, action) {
            const { cacheKey, items, meta, summary, academicYearOptions, majorOptions } = action.payload;
            const mergedItems = items.map((row) => {
                const key = String(row.id);
                if (Object.hasOwn(state.classCache.details, key)) {
                    return { ...row, notes: state.classCache.details[key] };
                }
                return row;
            });
            state.classCache.pages[cacheKey] = {
                items: mergedItems,
                meta,
                cachedAt: Date.now(),
            };
            if (summary) {
                state.classCache.summary = summary;
            }
            if (Array.isArray(academicYearOptions)) {
                state.classCache.academicYearOptions = academicYearOptions;
            }
            if (Array.isArray(majorOptions)) {
                state.classCache.majorOptions = majorOptions;
            }
        },
        setClassDetailCache(state, action) {
            const { id, notes } = action.payload;
            const key = String(id);
            const normalized = notes ?? '';
            state.classCache.details[key] = normalized;
            Object.values(state.classCache.pages).forEach((pageEntry) => {
                pageEntry.items = pageEntry.items.map((row) =>
                    String(row.id) === key ? { ...row, notes: normalized } : row,
                );
            });
        },
        patchClassAfterUpdate(state, action) {
            const { item, summary } = action.payload;
            const key = String(item.id);
            const normalized = item.notes ?? '';
            state.classCache.details[key] = normalized;
            if (summary) {
                state.classCache.summary = summary;
            }
            Object.keys(state.classCache.pages).forEach((pageKey) => {
                if (!pageKey.startsWith('ALL|ALL|')) {
                    delete state.classCache.pages[pageKey];
                    return;
                }
                const pageEntry = state.classCache.pages[pageKey];
                pageEntry.items = pageEntry.items.map((row) =>
                    String(row.id) === key ? { ...row, ...item, notes: normalized } : row,
                );
            });
        },
        patchClassAfterCreate(state, action) {
            const { item, summary } = action.payload;
            state.classCache.details[String(item.id)] = item.notes ?? '';
            if (summary) {
                state.classCache.summary = summary;
            }
            state.classCache.pages = {};
        },
        patchClassAfterDelete(state, action) {
            const { deletedId, summary } = action.payload;
            delete state.classCache.details[String(deletedId)];
            if (summary) {
                state.classCache.summary = summary;
            }
            state.classCache.pages = {};
        },
        setCalendarPageCache(state, action) {
            const { cacheKey, items, meta, summary, majorOptions, classOptions } = action.payload;
            const merged = items.map((row) => {
                const key = String(row.id);
                return Object.hasOwn(state.calendarCache.details, key)
                    ? { ...row, description: state.calendarCache.details[key] }
                    : row;
            });
            state.calendarCache.pages[cacheKey] = { items: merged, meta, cachedAt: Date.now() };
            if (summary) state.calendarCache.summary = summary;
            if (Array.isArray(majorOptions)) state.calendarCache.majorOptions = majorOptions;
            if (Array.isArray(classOptions)) state.calendarCache.classOptions = classOptions;
        },
        setCalendarMonthCache(state, action) {
            const { monthKey, items, summary, majorOptions, classOptions } = action.payload;
            const merged = items.map((row) => {
                const key = String(row.id);
                return Object.hasOwn(state.calendarCache.details, key)
                    ? { ...row, description: state.calendarCache.details[key] }
                    : row;
            });
            state.calendarCache.months[monthKey] = { items: merged, cachedAt: Date.now() };
            if (summary) state.calendarCache.summary = summary;
            if (Array.isArray(majorOptions)) state.calendarCache.majorOptions = majorOptions;
            if (Array.isArray(classOptions)) state.calendarCache.classOptions = classOptions;
        },
        setCalendarDetailCache(state, action) {
            const { id, description } = action.payload;
            const key = String(id);
            const normalized = description ?? '';
            state.calendarCache.details[key] = normalized;
            Object.values(state.calendarCache.pages).forEach((entry) => {
                entry.items = entry.items.map((row) => (String(row.id) === key ? { ...row, description: normalized } : row));
            });
            Object.values(state.calendarCache.months).forEach((entry) => {
                entry.items = entry.items.map((row) => (String(row.id) === key ? { ...row, description: normalized } : row));
            });
        },
        patchCalendarAfterUpdate(state, action) {
            const { item, summary } = action.payload;
            const key = String(item.id);
            const normalized = item.description ?? '';
            state.calendarCache.details[key] = normalized;
            if (summary) state.calendarCache.summary = summary;
            Object.keys(state.calendarCache.pages).forEach((pageKey) => {
                if (!pageKey.startsWith('ALL|ALL|')) {
                    delete state.calendarCache.pages[pageKey];
                    return;
                }
                const entry = state.calendarCache.pages[pageKey];
                entry.items = entry.items.map((row) => (String(row.id) === key ? { ...row, ...item, description: normalized } : row));
            });
            state.calendarCache.months = {};
        },
        patchCalendarAfterCreate(state, action) {
            const { item, summary } = action.payload;
            state.calendarCache.details[String(item.id)] = item.description ?? '';
            if (summary) state.calendarCache.summary = summary;
            state.calendarCache.pages = {};
            state.calendarCache.months = {};
        },
        patchCalendarAfterDelete(state, action) {
            const { deletedId, summary } = action.payload;
            delete state.calendarCache.details[String(deletedId)];
            if (summary) state.calendarCache.summary = summary;
            state.calendarCache.pages = {};
            state.calendarCache.months = {};
        },
        setScheduleMatrixCache(state, action) {
            const { matrixKey, items, options } = action.payload;
            const merged = items.map((row) => {
                const key = String(row.id);
                return Object.hasOwn(state.scheduleCache.details, key)
                    ? { ...row, notes: state.scheduleCache.details[key] }
                    : row;
            });
            state.scheduleCache.matrices[matrixKey] = { items: merged, cachedAt: Date.now() };
            if (options) {
                state.scheduleCache.options = options;
            }
        },
        setSchedulePageCache(state, action) {
            const { cacheKey, items, meta } = action.payload;
            const merged = items.map((row) => {
                const key = String(row.id);
                return Object.hasOwn(state.scheduleCache.details, key)
                    ? { ...row, notes: state.scheduleCache.details[key] }
                    : row;
            });
            state.scheduleCache.pages[cacheKey] = { items: merged, meta, cachedAt: Date.now() };
        },
        setScheduleDetailCache(state, action) {
            const { id, notes } = action.payload;
            const key = String(id);
            const normalized = notes ?? '';
            state.scheduleCache.details[key] = normalized;
            Object.values(state.scheduleCache.matrices).forEach((entry) => {
                entry.items = entry.items.map((row) => (String(row.id) === key ? { ...row, notes: normalized } : row));
            });
            Object.values(state.scheduleCache.pages).forEach((entry) => {
                entry.items = entry.items.map((row) => (String(row.id) === key ? { ...row, notes: normalized } : row));
            });
        },
        patchScheduleAfterMutation(state, action) {
            const { item, deletedId } = action.payload;
            if (deletedId) {
                delete state.scheduleCache.details[String(deletedId)];
            } else if (item) {
                state.scheduleCache.details[String(item.id)] = item.notes ?? '';
            }
            state.scheduleCache.matrices = {};
            state.scheduleCache.pages = {};
        },
        setPromotionCandidatesPageCache(state, action) {
            const { cacheKey, items, meta, summary, classOptions, majorOptions, grade12Ids } = action.payload;
            state.promotionGraduationCache.candidatesPages[cacheKey] = {
                items,
                meta,
                cachedAt: Date.now(),
            };
            if (summary) state.promotionGraduationCache.summary = summary;
            if (Array.isArray(classOptions) && classOptions.length > 0) {
                state.promotionGraduationCache.classOptions = classOptions;
            }
            if (Array.isArray(majorOptions) && majorOptions.length > 0) {
                state.promotionGraduationCache.majorOptions = majorOptions;
            }
            if (Array.isArray(grade12Ids)) {
                state.promotionGraduationCache.grade12Ids = grade12Ids;
            }
        },
        setPromotionHistoryPageCache(state, action) {
            const { cacheKey, items, meta } = action.payload;
            state.promotionGraduationCache.historyPages[cacheKey] = {
                items,
                meta,
                cachedAt: Date.now(),
            };
        },
        setPromotionHistoryDetailCache(state, action) {
            const { cacheKey, detail } = action.payload;
            state.promotionGraduationCache.historyDetails[cacheKey] = detail;
        },
        patchPromotionGraduationAfterMutation(state, action) {
            const { summary } = action.payload;
            if (summary) {
                state.promotionGraduationCache.summary = summary;
            }
            state.promotionGraduationCache.candidatesPages = {};
            state.promotionGraduationCache.historyPages = {};
            state.promotionGraduationCache.historyDetails = {};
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
    setAcademicYearPageCache,
    setAcademicYearDetailCache,
    patchAcademicYearAfterUpdate,
    patchAcademicYearAfterActivate,
    patchAcademicYearAfterCreate,
    patchAcademicYearAfterDelete,
    setMajorPageCache,
    setMajorDetailCache,
    patchMajorAfterUpdate,
    patchMajorAfterCreate,
    patchMajorAfterDelete,
    setSubjectPageCache,
    setSubjectDetailCache,
    patchSubjectAfterUpdate,
    patchSubjectAfterCreate,
    patchSubjectAfterDelete,
    setClassPageCache,
    setClassDetailCache,
    patchClassAfterUpdate,
    patchClassAfterCreate,
    patchClassAfterDelete,
    setCalendarPageCache,
    setCalendarMonthCache,
    setCalendarDetailCache,
    patchCalendarAfterUpdate,
    patchCalendarAfterCreate,
    patchCalendarAfterDelete,
    setScheduleMatrixCache,
    setSchedulePageCache,
    setScheduleDetailCache,
    patchScheduleAfterMutation,
    setPromotionCandidatesPageCache,
    setPromotionHistoryPageCache,
    setPromotionHistoryDetailCache,
    patchPromotionGraduationAfterMutation,
    addMajor,
    updateMajor,
    removeMajor,
    addRombel,
    addSubject,
} = academicSlice.actions;
export default academicSlice.reducer;
