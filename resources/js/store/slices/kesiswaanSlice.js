import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    permissionTypeCache: {
        pages: {},
        details: {},
        summary: null,
    },
    permissionCache: {
        pages: {},
        details: {},
        summary: null,
        typeOptions: [],
        studentOptions: [],
    },
    achievementCategoryCache: {
        pages: {},
        details: {},
        summary: null,
    },
    violationCategoryCache: {
        pages: {},
        details: {},
        summary: null,
    },
    pointTransactionCache: {
        pages: {},
        details: {},
        summaries: {},
        categoryOptions: {},
        studentOptions: [],
    },
    pointLeaderboardCache: {
        pages: {},
        summaries: {},
    },
    dormitoryCache: {
        pages: {},
        details: {},
        summary: null,
    },
    stats: {
        total_requests: 28,
        approved: 21,
        pending: 5,
        duty_outside: 8,
    },
    permissions: [
        {
            id: 'PRZ-2026-001',
            student_name: 'Randi Pangalila Putra',
            nis: '2024001',
            class: 'XII PPLG 1',
            campus: 'Putra',
            type: 'TUGAS_LUAR',
            type_label: 'Tugas Luar & Piket',
            start_date: '30 Nov 2026 (06:30)',
            end_date: '30 Nov 2026 (12:00)',
            duration: 'Setengah Hari',
            reason: 'Piket Instalasi Jaringan & Server Lab PPLG Unit Baru',
            approver: 'Ahmad Fauzi, S.Kom. (Kaprog PPLG)',
            attendance_impact: 'Dikecualikan (OFFICIAL_DUTY)',
            status: 'APPROVED',
        },
        {
            id: 'PRZ-2026-002',
            student_name: 'Salsa Bila Ramadhani',
            nis: '2024002',
            class: 'XI PPLG 2',
            campus: 'Putri',
            type: 'SAKIT',
            type_label: 'Izin Sakit (UKS)',
            start_date: '29 Nov 2026',
            end_date: '30 Nov 2026',
            duration: '2 Hari',
            reason: 'Demam tinggi dan istirahat di ruang UKS Unit SMK Putri',
            approver: 'Ustazah Fatimah Azzahra (BK Putri)',
            attendance_impact: 'Tidak Alpa (SICK)',
            status: 'APPROVED',
        },
        {
            id: 'PRZ-2026-003',
            student_name: 'Muhammad Zaky Al-Faruq',
            nis: '2024003',
            class: 'XII PPLG 1',
            campus: 'Putra',
            type: 'LOMBA/KEGIATAN',
            type_label: 'Lomba / Mewakili Sekolah',
            start_date: '01 Des 2026',
            end_date: '03 Des 2026',
            duration: '3 Hari',
            reason: 'Delegasi LKS SMK Tingkat Jawa Timur Bidang Web & Game Tech',
            approver: 'H. Mulyadi, S.E. (Waka Kesiswaan)',
            attendance_impact: 'Izin Resmi (EXCUSED)',
            status: 'APPROVED',
        },
        {
            id: 'PRZ-2026-004',
            student_name: 'Aisyah Putri Azzahra',
            nis: '2024004',
            class: 'X TBS 1',
            campus: 'Putri',
            type: 'DISPENSASI',
            type_label: 'Dispensasi Jam KBM',
            start_date: '30 Nov 2026 (09:30)',
            end_date: '30 Nov 2026 (11:30)',
            duration: '2 Jam Pelajaran',
            reason: 'Persiapan pameran kriya dan uji coba mesin jahit bordir digital',
            approver: 'Dewi Sartika, S.Sn. (Kaprog TBS)',
            attendance_impact: 'Dispensasi Kelas (EXCUSED)',
            status: 'APPROVED',
        },
        {
            id: 'PRZ-2026-005',
            student_name: 'Faris Dimas Hidayatullah',
            nis: '2024005',
            class: 'XI PPLG 1',
            campus: 'Putra',
            type: 'IZIN',
            type_label: 'Izin Keluarga Mandiri',
            start_date: '02 Des 2026',
            end_date: '02 Des 2026',
            duration: '1 Hari',
            reason: 'Menghadiri walimatul ursy keluarga kandung di Bangkalan',
            approver: 'Menunggu Verifikasi Pengasuh',
            attendance_impact: 'Menunggu Persetujuan',
            status: 'SUBMITTED',
        },
        {
            id: 'PRZ-2026-006',
            student_name: 'Bahrul Ulum As-Suyuthi',
            nis: '2024007',
            class: 'X RPL 2',
            campus: 'Putra',
            type: 'TUGAS_LUAR',
            type_label: 'Tugas Luar & Piket',
            start_date: '30 Nov 2026 (13:00)',
            end_date: '30 Nov 2026 (16:00)',
            duration: 'Sesi Siang',
            reason: 'Piket pemeliharaan CCTV dan RFID terminal gate pos keamanan',
            approver: 'Komandan Subhan (Koordinator Satpam)',
            attendance_impact: 'Dikecualikan (OFFICIAL_DUTY)',
            status: 'APPROVED',
        },
        {
            id: 'PRZ-2026-007',
            student_name: 'Nabila Syakirah',
            nis: '2024006',
            class: 'XII TB 2',
            campus: 'Putri',
            type: 'IZIN',
            type_label: 'Dispensasi Pulang Awal',
            start_date: '28 Nov 2026',
            end_date: '29 Nov 2026',
            duration: '2 Hari',
            reason: 'Permintaan pulang tanpa surat keterangan dokter/wali resmi',
            approver: 'Fatimah Azzahra, S.Psi. (Guru BK Putri)',
            attendance_impact: 'Tidak Disetujui (Alpa jika tidak hadir)',
            status: 'REJECTED',
        },
    ],
    takzirStats: {
        total_violations: 38,
        active_cases: 7,
        resolved_cases: 31,
        highest_points: 25,
    },
    takzirViolations: [
        {
            id: 'TKZ-2026-011',
            student_name: 'Ahmad Raziqin',
            nis: '2024018',
            class: 'X RPL 1',
            campus: 'Putra',
            category: 'Ringan',
            points: 5,
            violation: 'Terlambat masuk halaqah tahfidz shubuh 15 menit',
            date: '30 Nov 2026',
            counselor: 'Ust. Ilham Wahyudi, S.Psi.',
            sanction: "Membaca Al-Qur'an 1 Juz di serambi masjid",
            status: 'Dalam Pembinaan',
        },
        {
            id: 'TKZ-2026-012',
            student_name: 'Dimas Maulana Akbar',
            nis: '2024029',
            class: 'XI TKJ 1',
            campus: 'Putra',
            category: 'Sedang',
            points: 15,
            violation: 'Menggunakan perangkat gawai saat jam praktik tanpa izin instruktur',
            date: '27 Nov 2026',
            counselor: 'Ustadz Ridwan Al-Mansyur',
            sanction: 'Penyitaan sementara oleh BK & piket kebersihan lab 3 hari',
            status: 'Selesai Dibina',
        },
        {
            id: 'TKZ-2026-013',
            student_name: 'Putri Ayu Wandira',
            nis: '2024045',
            class: 'X TB 2',
            campus: 'Putri',
            category: 'Ringan',
            points: 5,
            violation: 'Atribut seragam pramuka tidak lengkap pada upacara',
            date: '28 Nov 2026',
            counselor: 'Ustazah Fatimah Azzahra',
            sanction: 'Peringatan lisan & resume tata tertib santriwati',
            status: 'Selesai Dibina',
        },
        {
            id: 'TKZ-2026-014',
            student_name: 'Fauzan Hafiz',
            nis: '2024033',
            class: 'XII RPL 1',
            campus: 'Putra',
            category: 'Sedang',
            points: 20,
            violation: 'Tidak mengikuti KBM sesi kejuruan tanpa keterangan (bolos)',
            date: '24 Nov 2026',
            counselor: 'Ahmad Fauzi, S.Kom.',
            sanction: 'Surat Peringatan 1 (SP1) & hafalan Juz 30',
            status: 'Dalam Pembinaan',
        },
        {
            id: 'TKZ-2026-015',
            student_name: 'Indah Permatasari',
            nis: '2024052',
            class: 'XI TB 2',
            campus: 'Putri',
            category: 'Ringan',
            points: 5,
            violation: 'Terlambat hadir pada jam pelajaran praktik bengkel setelah istirahat',
            date: '23 Nov 2026',
            counselor: "Ustadzah Halimah As-Sa'diyah",
            sanction: 'Pembinaan disiplin & piket kebersihan bengkel 2 hari',
            status: 'Selesai Dibina',
        },
    ],
    dormStats: {
        total_dorms: 10,
        total_capacity: 480,
        mukim_students: 432,
        occupancy_rate: '90%',
    },
    dormitories: [
        {
            code: 'KMR-GZ-01',
            building: 'Gedung Al-Ghazali (Putra)',
            room_name: 'Kamar 01 - Abu Bakar Ash-Shiddiq',
            campus: 'Putra',
            capacity: 16,
            occupied: 15,
            supervisor: 'Ust. Ridwan Al-Mansyur',
            status: 'Tersedia 1 Bed',
        },
        {
            code: 'KMR-GZ-02',
            building: 'Gedung Al-Ghazali (Putra)',
            room_name: 'Kamar 02 - Umar Bin Khattab',
            campus: 'Putra',
            capacity: 16,
            occupied: 16,
            supervisor: 'Ust. Ridwan Al-Mansyur',
            status: 'Kapasitas Penuh',
        },
        {
            code: 'KMR-IS-01',
            building: 'Gedung Ibnu Sina (Putra)',
            room_name: 'Kamar 01 - Utsman Bin Affan',
            campus: 'Putra',
            capacity: 14,
            occupied: 13,
            supervisor: 'Ust. Farid Wajdi',
            status: 'Tersedia 1 Bed',
        },
        {
            code: 'KMR-KJ-01',
            building: 'Gedung Khadijah (Putri)',
            room_name: 'Kamar 01 - Siti Khadijah Al-Kubra',
            campus: 'Putri',
            capacity: 18,
            occupied: 18,
            supervisor: 'Ustadzah Halimah',
            status: 'Kapasitas Penuh',
        },
        {
            code: 'KMR-AY-01',
            building: 'Gedung Aisyah (Putri)',
            room_name: 'Kamar 01 - Ummul Mukminin Aisyah',
            campus: 'Putri',
            capacity: 18,
            occupied: 16,
            supervisor: 'Ustadzah Nurul',
            status: 'Tersedia 2 Bed',
        },
    ],
    permissionTypes: [
        {
            id: 'TYP-01',
            code: 'SAKIT',
            name: 'Izin Sakit (Surat Dokter / UKS)',
            attendance_impact: 'Tidak Alpa (SICK)',
            requires_attachment: true,
            free_gate: true,
            approver_role: 'Wali Kelas & Petugas UKS',
            description: 'Sakit dengan surat keterangan dokter, wali murid, atau observasi ruang UKS.',
            active: true,
        },
        {
            id: 'TYP-02',
            code: 'IZIN',
            name: 'Izin Kepentingan Keluarga',
            attendance_impact: 'Izin Resmi (EXCUSED)',
            requires_attachment: true,
            free_gate: false,
            approver_role: 'Wali Kelas & Guru BK',
            description: 'Keperluan keluarga mendadak/resmi yang diajukan orang tua/wali murid.',
            active: true,
        },
        {
            id: 'TYP-03',
            code: 'TUGAS_LUAR',
            name: 'Tugas Luar / Lomba & Piket',
            attendance_impact: 'Dikecualikan (OFFICIAL_DUTY)',
            requires_attachment: true,
            free_gate: true,
            approver_role: 'Kaprog PPLG/TBS & Waka Kesiswaan',
            description: 'Delegasi LKS, kunjungan industri, atau tugas pemeliharaan lab & sarpras.',
            active: true,
        },
        {
            id: 'TYP-04',
            code: 'DISPENSASI',
            name: 'Dispensasi Jam KBM / Praktik',
            attendance_impact: 'Dispensasi Kelas (EXCUSED)',
            requires_attachment: false,
            free_gate: true,
            approver_role: 'Guru Pengampu & Guru BK',
            description: 'Izin sementara meninggalkan jam pelajaran tertentu untuk kegiatan resmi sekolah.',
            active: true,
        },
    ],
};

const kesiswaanSlice = createSlice({
    name: 'kesiswaan',
    initialState,
    reducers: {
        addPermission(state, action) {
            state.permissions.unshift(action.payload);
            state.stats.total_requests += 1;
            if (action.payload.status === 'SUBMITTED') {
                state.stats.pending += 1;
            } else if (action.payload.status === 'APPROVED') {
                state.stats.approved += 1;
            }
        },
        updatePermissionStatus(state, action) {
            const { id, status, impact } = action.payload;
            const prevItem = state.permissions.find((p) => p.id === id);
            if (prevItem && prevItem.status !== status) {
                if (prevItem.status === 'SUBMITTED') state.stats.pending = Math.max(0, state.stats.pending - 1);
                if (prevItem.status === 'APPROVED') state.stats.approved = Math.max(0, state.stats.approved - 1);
                if (status === 'APPROVED') state.stats.approved += 1;
                if (status === 'SUBMITTED') state.stats.pending += 1;
            }
            state.permissions = state.permissions.map((p) =>
                p.id === id
                    ? {
                        ...p,
                        status,
                        attendance_impact: impact || p.attendance_impact,
                    }
                    : p,
            );
        },
        addTakzirRecord(state, action) {
            state.takzirViolations.unshift(action.payload);
            state.takzirStats.total_violations += 1;
            state.takzirStats.active_cases += 1;
        },
        toggleTakzirStatus(state, action) {
            state.takzirViolations = state.takzirViolations.map((item) => {
                if (item.id !== action.payload) return item;
                const done = item.status === 'Selesai Dibina';
                if (done) {
                    state.takzirStats.resolved_cases = Math.max(0, state.takzirStats.resolved_cases - 1);
                    state.takzirStats.active_cases += 1;
                } else {
                    state.takzirStats.active_cases = Math.max(0, state.takzirStats.active_cases - 1);
                    state.takzirStats.resolved_cases += 1;
                }
                return { ...item, status: done ? 'Dalam Pembinaan' : 'Selesai Dibina' };
            });
        },
        addPermissionType(state, action) {
            state.permissionTypes.unshift(action.payload);
        },
        togglePermissionTypeStatus(state, action) {
            state.permissionTypes = state.permissionTypes.map((t) =>
                t.id === action.payload ? { ...t, active: !t.active } : t,
            );
        },
        removePermissionType(state, action) {
            state.permissionTypes = state.permissionTypes.filter((t) => t.id !== action.payload);
        },
        setPermissionTypePageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.permissionTypeCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.permissionTypeCache.summary = summary;
        },
        setPermissionTypeDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.permissionTypeCache.details[String(id)] = detail;
        },
        patchPermissionTypeAfterMutation(state, action) {
            const { summary, detail, deletedId } = action.payload;
            if (summary) state.permissionTypeCache.summary = summary;
            if (deletedId) {
                delete state.permissionTypeCache.details[String(deletedId)];
            } else if (detail?.id) {
                state.permissionTypeCache.details[String(detail.id)] = detail;
            }
            state.permissionTypeCache.pages = {};
            state.permissionCache.pages = {};
        },
        setAchievementCategoryPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.achievementCategoryCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.achievementCategoryCache.summary = summary;
        },
        setAchievementCategoryDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.achievementCategoryCache.details[String(id)] = detail;
        },
        patchAchievementCategoryAfterMutation(state, action) {
            const { summary, deletedId } = action.payload;
            if (summary) state.achievementCategoryCache.summary = summary;
            if (deletedId) delete state.achievementCategoryCache.details[String(deletedId)];
            state.achievementCategoryCache.pages = {};
            state.pointTransactionCache.pages = {};
        },
        setViolationCategoryPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.violationCategoryCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.violationCategoryCache.summary = summary;
        },
        setViolationCategoryDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.violationCategoryCache.details[String(id)] = detail;
        },
        patchViolationCategoryAfterMutation(state, action) {
            const { summary, deletedId } = action.payload;
            if (summary) state.violationCategoryCache.summary = summary;
            if (deletedId) delete state.violationCategoryCache.details[String(deletedId)];
            state.violationCategoryCache.pages = {};
            state.pointTransactionCache.pages = {};
        },
        setPointTransactionPageCache(state, action) {
            const { cacheKey, kind, items, meta, summary, categoryOptions, studentOptions } = action.payload;
            state.pointTransactionCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.pointTransactionCache.summaries[kind] = summary;
            if (Array.isArray(categoryOptions)) state.pointTransactionCache.categoryOptions[kind] = categoryOptions;
            if (Array.isArray(studentOptions) && studentOptions.length > 0) {
                state.pointTransactionCache.studentOptions = studentOptions;
            }
        },
        setPointTransactionDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.pointTransactionCache.details[String(id)] = detail;
        },
        patchPointTransactionAfterMutation(state, action) {
            const { kind, summary, detail, deletedId } = action.payload;
            if (summary && kind) state.pointTransactionCache.summaries[kind] = summary;
            if (deletedId) {
                delete state.pointTransactionCache.details[String(deletedId)];
            } else if (detail?.id) {
                state.pointTransactionCache.details[String(detail.id)] = detail;
            }
            state.pointTransactionCache.pages = {};
            state.pointLeaderboardCache.pages = {};
            state.pointLeaderboardCache.summaries = {};
        },
        setPointLeaderboardPageCache(state, action) {
            const { cacheKey, kind, items, meta, summary } = action.payload;
            state.pointLeaderboardCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.pointLeaderboardCache.summaries[kind] = summary;
        },
        setDormitoryPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.dormitoryCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.dormitoryCache.summary = summary;
        },
        setDormitoryDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.dormitoryCache.details[String(id)] = detail;
        },
        patchDormitoryAfterMutation(state, action) {
            const { summary, deletedId } = action.payload;
            if (summary) state.dormitoryCache.summary = summary;
            if (deletedId) delete state.dormitoryCache.details[String(deletedId)];
            state.dormitoryCache.pages = {};
        },
        setPermissionPageCache(state, action) {
            const { cacheKey, items, meta, summary, typeOptions, studentOptions } = action.payload;
            state.permissionCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.permissionCache.summary = summary;
            if (Array.isArray(typeOptions)) state.permissionCache.typeOptions = typeOptions;
            if (Array.isArray(studentOptions)) state.permissionCache.studentOptions = studentOptions;
        },
        setPermissionDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.permissionCache.details[String(id)] = detail;
        },
        patchPermissionAfterMutation(state, action) {
            const { summary, detail } = action.payload;
            if (summary) state.permissionCache.summary = summary;
            if (detail?.id) {
                state.permissionCache.details[String(detail.id)] = detail;
            }
            state.permissionCache.pages = {};
        },
        setAchievementCategoryPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.achievementCategoryCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.achievementCategoryCache.summary = summary;
        },
        setAchievementCategoryDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.achievementCategoryCache.details[String(id)] = detail;
        },
        patchAchievementCategoryAfterMutation(state, action) {
            const { summary, deletedId } = action.payload;
            if (summary) state.achievementCategoryCache.summary = summary;
            if (deletedId) delete state.achievementCategoryCache.details[String(deletedId)];
            state.achievementCategoryCache.pages = {};
            state.pointTransactionCache.pages = {};
        },
        setViolationCategoryPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.violationCategoryCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.violationCategoryCache.summary = summary;
        },
        setViolationCategoryDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.violationCategoryCache.details[String(id)] = detail;
        },
        patchViolationCategoryAfterMutation(state, action) {
            const { summary, deletedId } = action.payload;
            if (summary) state.violationCategoryCache.summary = summary;
            if (deletedId) delete state.violationCategoryCache.details[String(deletedId)];
            state.violationCategoryCache.pages = {};
            state.pointTransactionCache.pages = {};
        },
        setPointTransactionPageCache(state, action) {
            const { cacheKey, kind, items, meta, summary, categoryOptions, studentOptions } = action.payload;
            state.pointTransactionCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.pointTransactionCache.summaries[kind] = summary;
            if (Array.isArray(categoryOptions)) state.pointTransactionCache.categoryOptions[kind] = categoryOptions;
            if (Array.isArray(studentOptions) && studentOptions.length > 0) {
                state.pointTransactionCache.studentOptions = studentOptions;
            }
        },
        setPointTransactionDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.pointTransactionCache.details[String(id)] = detail;
        },
        patchPointTransactionAfterMutation(state, action) {
            const { kind, summary, detail, deletedId } = action.payload;
            if (summary && kind) state.pointTransactionCache.summaries[kind] = summary;
            if (deletedId) {
                delete state.pointTransactionCache.details[String(deletedId)];
            } else if (detail?.id) {
                state.pointTransactionCache.details[String(detail.id)] = detail;
            }
            state.pointTransactionCache.pages = {};
            state.pointLeaderboardCache.pages = {};
            state.pointLeaderboardCache.summaries = {};
        },
        setPointLeaderboardPageCache(state, action) {
            const { cacheKey, kind, items, meta, summary } = action.payload;
            state.pointLeaderboardCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.pointLeaderboardCache.summaries[kind] = summary;
        },
        setDormitoryPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.dormitoryCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.dormitoryCache.summary = summary;
        },
        setDormitoryDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.dormitoryCache.details[String(id)] = detail;
        },
        patchDormitoryAfterMutation(state, action) {
            const { summary, deletedId } = action.payload;
            if (summary) state.dormitoryCache.summary = summary;
            if (deletedId) delete state.dormitoryCache.details[String(deletedId)];
            state.dormitoryCache.pages = {};
        },
    },
});

export const {
    addPermission,
    updatePermissionStatus,
    addTakzirRecord,
    toggleTakzirStatus,
    addPermissionType,
    togglePermissionTypeStatus,
    removePermissionType,
    setPermissionTypePageCache,
    setPermissionTypeDetailCache,
    patchPermissionTypeAfterMutation,
    setPermissionPageCache,
    setPermissionDetailCache,
    patchPermissionAfterMutation,
    setAchievementCategoryPageCache,
    setAchievementCategoryDetailCache,
    patchAchievementCategoryAfterMutation,
    setViolationCategoryPageCache,
    setViolationCategoryDetailCache,
    patchViolationCategoryAfterMutation,
    setPointTransactionPageCache,
    setPointTransactionDetailCache,
    patchPointTransactionAfterMutation,
    setPointLeaderboardPageCache,
    setDormitoryPageCache,
    setDormitoryDetailCache,
    patchDormitoryAfterMutation,
} = kesiswaanSlice.actions;
export default kesiswaanSlice.reducer;
