import { createSlice } from '@reduxjs/toolkit';

const DEFAULT_STUDENT_EXTRAS = {
    birth_place: 'Pamekasan, Jawa Timur',
    birth_date: '14 Agustus 2009',
    religion: 'Islam',
    address: 'Jl. Raya Pegantenan Km. 6, Kec. Pegantenan, Kab. Pamekasan',
    phone: '0852-3344-5566',
    entry_year: '2024 / 2025',
    homeroom_teacher: 'Ahmad Fauzi, S.Kom., M.T.',
    guardian_name: 'H. Abdul Karim',
    guardian_relation: 'Ayah Kandung',
    guardian_phone: '0812-3456-7890',
    guardian_job: 'Wiraswasta',
};

const initialState = {
    studentCache: {
        pages: {},
        details: {},
        summary: null,
        classOptions: [],
    },
    rfidCache: {
        pages: {},
        details: {},
        summary: null,
        studentOptions: [],
        deviceOptions: [],
    },
    mutationCache: {
        pages: {},
        details: {},
        summary: null,
        alumniHighlights: [],
        activeStudentOptions: [],
        classOptions: [],
    },
    teacherCache: {
        pages: {},
        details: {},
        summary: null,
    },
    teacherAssignmentCache: {
        pages: {},
        details: {},
        summary: null,
        teacherOptions: [],
    },
    waliBkCache: {
        pages: {},
        details: {},
        summary: null,
        classOptions: [],
        academicYearOptions: [],
        teacherOptions: [],
    },
    staffCache: {
        pages: {},
        details: {},
        summary: null,
    },
    stats: {
        total_siswa: 542,
        siswa_putra: 312,
        siswa_putri: 230,
        rfid_terdaftar: 538,
        rfid_coverage: '99.2%',
        total_guru: 48,
        guru_lintas_unit: 6,
        total_staf: 28,
        mutasi_masuk: 14,
        mutasi_keluar: 3,
        alumni_lulus: 168,
    },
    students: [
        {
            id: 'sis-001',
            nis: '2024001',
            nisn: '0081234567',
            name: 'Randi Pangalila Putra',
            gender: 'L',
            campus: 'Putra',
            rombel: 'XII PPLG 1',
            major: 'Pengembangan Perangkat Lunak dan Gim (PPLG)',
            rfid_uid: 'E2:80:68:5A',
            status: 'Aktif',
            sso_account: 'randi.p@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
        },
        {
            id: 'sis-002',
            nis: '2024002',
            nisn: '0081234568',
            name: 'Salsa Bila Ramadhani',
            gender: 'P',
            campus: 'Putri',
            rombel: 'XI PPLG 2',
            major: 'Pengembangan Perangkat Lunak dan Gim (PPLG)',
            rfid_uid: 'C4:12:88:9F',
            status: 'Aktif',
            sso_account: 'salsa.ramadhani@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            guardian_name: 'H. Zainal Ramadhani',
        },
        {
            id: 'sis-003',
            nis: '2024003',
            nisn: '0081234569',
            name: 'Muhammad Zaky Al-Faruq',
            gender: 'L',
            campus: 'Putra',
            rombel: 'XII PPLG 1',
            major: 'Pengembangan Perangkat Lunak dan Gim (PPLG)',
            rfid_uid: 'A9:44:32:1B',
            status: 'Tugas Luar',
            sso_account: 'zaky.alfaruq@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
        },
        {
            id: 'sis-004',
            nis: '2024004',
            nisn: '0081234570',
            name: 'Aisyah Putri Azzahra',
            gender: 'P',
            campus: 'Putri',
            rombel: 'X TBS 1',
            major: 'Tata Busana (TBS)',
            rfid_uid: 'F1:90:54:2C',
            status: 'Aktif',
            sso_account: 'aisyah.putri@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            entry_year: '2026 / 2027',
            homeroom_teacher: 'Dewi Sartika, S.Sn.',
        },
        {
            id: 'sis-005',
            nis: '2024005',
            nisn: '0081234571',
            name: 'Faris Dimas Hidayatullah',
            gender: 'L',
            campus: 'Putra',
            rombel: 'XI PPLG 1',
            major: 'Pengembangan Perangkat Lunak dan Gim (PPLG)',
            rfid_uid: 'D8:71:09:44',
            status: 'Aktif',
            sso_account: 'faris.dimas@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            entry_year: '2025 / 2026',
        },
        {
            id: 'sis-006',
            nis: '2024006',
            nisn: '0081234572',
            name: 'Nabila Syakirah',
            gender: 'P',
            campus: 'Putri',
            rombel: 'XII TBS 1',
            major: 'Tata Busana (TBS)',
            rfid_uid: 'B3:35:77:8E',
            status: 'Izin Resmi',
            sso_account: 'nabila.syakirah@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            homeroom_teacher: 'Dewi Sartika, S.Sn.',
        },
        {
            id: 'sis-007',
            nis: '2024007',
            nisn: '0081234573',
            name: 'Bahrul Ulum As-Suyuthi',
            gender: 'L',
            campus: 'Putra',
            rombel: 'X PPLG 1',
            major: 'Pengembangan Perangkat Lunak dan Gim (PPLG)',
            rfid_uid: 'E7:22:90:1D',
            status: 'Aktif',
            sso_account: 'bahrul.ulum@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            entry_year: '2026 / 2027',
        },
        {
            id: 'sis-008',
            nis: '2024008',
            nisn: '0081234574',
            name: 'Bagus Setiawan',
            gender: 'L',
            campus: 'Putra',
            rombel: 'XII PPLG 1',
            major: 'Pengembangan Perangkat Lunak dan Gim (PPLG)',
            rfid_uid: '99:10:02:3D',
            status: 'Aktif',
            sso_account: 'bagus.setiawan@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            homeroom_teacher: 'Ahmad Fauzi, S.Kom., M.T.',
        },
        {
            id: 'sis-009',
            nis: '2024009',
            nisn: '0081234575',
            name: 'Zahra Maulidina',
            gender: 'P',
            campus: 'Putri',
            rombel: 'XII PPLG 2',
            major: 'Pengembangan Perangkat Lunak dan Gim (PPLG)',
            rfid_uid: 'D4:51:20:8A',
            status: 'Aktif',
            sso_account: 'zahra.maulidina@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            homeroom_teacher: 'Siti Nurhaliza, S.Pd.',
        },
        {
            id: 'sis-010',
            nis: '2024010',
            nisn: '0081234576',
            name: 'Nadia Kusuma Wardani',
            gender: 'P',
            campus: 'Putri',
            rombel: 'XII TBS 1',
            major: 'Tata Busana (TBS)',
            rfid_uid: 'C1:74:89:3B',
            status: 'Aktif',
            sso_account: 'nadia.wardani@almujtama.sch.id',
            photo: null,
            ...DEFAULT_STUDENT_EXTRAS,
            homeroom_teacher: 'Dewi Sartika, S.Sn.',
        },
    ],
    studentAttendanceSample: [
        { date: '01 Des 2026', tap_in: '06:34:12', tap_out: '15:12:04', terminal: 'Gate Utama Putra #01', status: 'Hadir Tepat Waktu' },
        { date: '30 Nov 2026', tap_in: '06:39:40', tap_out: '15:15:21', terminal: 'Gate Utama Putra #01', status: 'Hadir Tepat Waktu' },
        { date: '29 Nov 2026', tap_in: '07:08:11', tap_out: '15:10:09', terminal: 'Gate Utama Putra #02', status: 'Terlambat 8 Menit' },
        { date: '28 Nov 2026', tap_in: '06:31:55', tap_out: '15:09:44', terminal: 'Gate Utama Putra #01', status: 'Hadir Tepat Waktu' },
    ],
    studentPointSample: [
        { date: '25 Nov 2026', type: 'PRESTASI', category: 'Kehadiran Sempurna', description: 'Kehadiran penuh tanpa alpa bulan November', points: '+30 Poin' },
        { date: '10 Nov 2026', type: 'PRESTASI', category: 'Lomba LKS', description: 'Finalis LKS Tingkat Kabupaten Bidang Web Design', points: '+35 Poin' },
        { date: '29 Nov 2026', type: 'PELANGGARAN', category: 'Keterlambatan', description: 'Terlambat apel pagi 8 menit', points: '-5 Poin' },
    ],
    rfidCards: [
        {
            uid: 'E2:80:68:5A',
            owner: 'Randi Pangalila Putra',
            role: 'Siswa (XII RPL 1)',
            campus: 'Putra',
            type: 'Mifare Classic 1K',
            issued_at: '15 Juli 2024',
            last_tap: 'Hari Ini 06:48 WIB',
            terminal: 'Gate Utama Putra (Inbound-01)',
            status: 'Aktif',
            gates: ['Gate Utama Putra', 'Perpustakaan & Lab Kejuruan'],
            block_reason: '',
        },
        {
            uid: 'C4:12:88:9F',
            owner: 'Salsa Bila Ramadhani',
            role: 'Siswa (XI TKJ 2)',
            campus: 'Putri',
            type: 'Mifare Classic 1K',
            issued_at: '17 Juli 2024',
            last_tap: 'Hari Ini 06:42 WIB',
            terminal: 'Gate Utama Putri (Inbound-01)',
            status: 'Aktif',
            gates: ['Gate Utama Putri', 'Perpustakaan & Lab Kejuruan'],
            block_reason: '',
        },
        {
            uid: 'A9:44:32:1B',
            owner: 'Muhammad Zaky Al-Faruq',
            role: 'Siswa (XII RPL 1)',
            campus: 'Putra',
            type: 'Mifare Ultralight C',
            issued_at: '15 Juli 2024',
            last_tap: 'Kemarin 17:15 WIB',
            terminal: 'Pos Satpam Barat (Outbound-02)',
            status: 'Aktif',
            gates: ['Gate Utama Putra', 'Pos Satpam Barat'],
            block_reason: '',
        },
        {
            uid: 'F1:90:54:2C',
            owner: 'Aisyah Putri Azzahra',
            role: 'Siswa (X TB 1)',
            campus: 'Putri',
            type: 'Mifare Classic 1K',
            issued_at: '12 Juli 2025',
            last_tap: 'Hari Ini 06:55 WIB',
            terminal: 'Gate Utama Putri (Inbound-02)',
            status: 'Aktif',
            gates: ['Gate Utama Putri'],
            block_reason: '',
        },
        {
            uid: '99:AA:BB:CC',
            owner: 'Kartu Cadangan #01',
            role: 'Cadangan Standby',
            campus: 'Data Center Pusat',
            type: 'Mifare Classic 1K',
            issued_at: '01 Jan 2026',
            last_tap: '-',
            terminal: 'Loket Pendaftaran',
            status: 'Belum Ditautkan',
            gates: [],
            block_reason: '',
        },
        {
            uid: '77:88:99:00',
            owner: 'Kartu Dilaporkan Hilang',
            role: 'Siswa (M. Rizky - Mutasi)',
            campus: 'Putra',
            type: 'Mifare Classic 1K',
            issued_at: '20 Juli 2024',
            last_tap: '14 Nov 2025',
            terminal: 'Gate Utama Putra',
            status: 'Terblokir',
            gates: [],
            block_reason: 'Laporan kehilangan kartu oleh wali murid',
        },
    ],
    mutations: [
        {
            id: 'mut-001',
            name: 'Fahmi Ahmad Maulana',
            nis: '2026045',
            type: 'Mutasi Masuk',
            date: '10 Jan 2026',
            from_to: 'Dari: SMK TI Global Malang',
            target_class: 'XI RPL 1 (SMK Putra)',
            certificate_no: '421.5/112/SMK-TI/2026',
            status: 'Terverifikasi & Aktif',
            notes: 'Pindahan domisili orang tua ke Pamekasan. Berkas Dapodik lengkap.',
        },
        {
            id: 'mut-002',
            name: 'Dewi Nur Halimah',
            nis: '2026046',
            type: 'Mutasi Masuk',
            date: '05 Jan 2026',
            from_to: 'Dari: SMK Negeri 1 Surabaya',
            target_class: 'X TB 2 (SMK Putri)',
            certificate_no: '421.5/084/SMKN1/2026',
            status: 'Menunggu Surat Pengesahan',
            notes: 'Verifikasi transkrip nilai semester gasal sedang diproses dinas.',
        },
        {
            id: 'mut-003',
            name: 'Rizal Fikri Pratama',
            nis: '2024019',
            type: 'Mutasi Keluar',
            date: '18 Des 2025',
            from_to: 'Ke: SMK Negeri 2 Bangkalan',
            target_class: 'Kelas Asal: XI TKJ 2 (SMK Putra)',
            certificate_no: '422/305/SMK-AM/2025',
            status: 'Selesai (Surat Keluar Diterbitkan)',
            notes: 'Bebas tanggungan laboratorium, perpustakaan, dan tata usaha telah disahkan.',
        },
    ],
    alumniHighlights: [
        {
            generation: 'Angkatan 2025 (Al-Fatih)',
            total_graduated: 168,
            kerja: '54% (Industri Software & Network)',
            kuliah: '32% (PTN & Politeknik Vokasi)',
            wirausaha: '14% (Kriya & Bisnis Digital)',
        },
    ],
    teachers: [
        {
            id: 'gur-001',
            nip: '198804152015051001',
            niy: 'AM-2015-081',
            name: 'Ahmad Fauzi, S.Kom., M.T.',
            gender: 'L',
            homebase: 'SMK Putra',
            type: 'Guru Produktif Kejuruan',
            subject: 'Pemrograman Web & Mobile',
            role: 'Wali Kelas XII PPLG 1 & Kaprog PPLG',
            phone: '0812-3456-7890',
            sso_account: 'ahmad.fauzi@almujtama.sch.id',
            status: 'Aktif Mengajar',
            cross_campus: true,
            birth_place: 'Pamekasan, Jawa Timur',
            birth_date: '15 April 1988',
            education: 'S2 Teknik Informatika (ITS)',
            address: 'Perum Pegantenan Blok C-12, Kec. Pegantenan, Kab. Pamekasan',
            join_year: '2015',
            employment_status: 'Guru Tetap Yayasan (GTY)',
            rfid_uid: 'G1:4A:90:12',
            weekly_hours: 24,
            photo: null,
        },
        {
            id: 'gur-002',
            nip: '199201102019031002',
            niy: 'AM-2019-112',
            name: 'Budi Santoso, S.T.',
            gender: 'L',
            homebase: 'SMK Putra',
            type: 'Guru Produktif Kejuruan',
            subject: 'Administrasi Server Jaringan',
            role: 'Wali Kelas XI PPLG 1 & Guru Gim',
            phone: '0821-4321-9876',
            sso_account: 'budi.santoso@almujtama.sch.id',
            status: 'Aktif Mengajar',
            cross_campus: false,
            birth_place: 'Pamekasan, Jawa Timur',
            birth_date: '10 Januari 1992',
            education: 'S1 Teknik Elektro',
            address: 'Jl. Raya Pegantenan Km. 4, Pamekasan',
            join_year: '2019',
            employment_status: 'Guru Tetap Yayasan (GTY)',
            rfid_uid: 'G2:11:7C:21',
            weekly_hours: 24,
            photo: null,
        },
        {
            id: 'gur-003',
            nip: '198709222014042003',
            niy: 'AM-2014-065',
            name: 'Siti Nurhaliza, S.Pd.',
            gender: 'P',
            homebase: 'SMK Putri',
            type: 'Guru Normatif / Adaptif',
            subject: 'Bahasa Inggris Kejuruan',
            role: 'Koordinator Bahasa Asing',
            phone: '0878-1122-3344',
            sso_account: 'siti.nurhaliza@almujtama.sch.id',
            status: 'Aktif Mengajar',
            cross_campus: true,
            birth_place: 'Sumenep, Jawa Timur',
            birth_date: '22 September 1987',
            education: 'S1 Pendidikan Bahasa Inggris',
            address: 'Kompleks Perumahan Guru Putri Blok B-03, Pegantenan',
            join_year: '2014',
            employment_status: 'Guru Tetap Yayasan (GTY)',
            rfid_uid: 'G3:88:12:40',
            weekly_hours: 20,
            photo: null,
        },
        {
            id: 'gur-004',
            nip: '199003182017082004',
            niy: 'AM-2017-094',
            name: 'Dewi Sartika, S.Sn.',
            gender: 'P',
            homebase: 'SMK Putri',
            type: 'Guru Produktif Kejuruan',
            subject: 'Desain Busana & Pola Digital',
            role: 'Kaprog Tata Busana & Kriya',
            phone: '0857-9988-7766',
            sso_account: 'dewi.sartika@almujtama.sch.id',
            status: 'Aktif Mengajar',
            cross_campus: false,
            birth_place: 'Surabaya, Jawa Timur',
            birth_date: '18 Maret 1990',
            education: 'S1 Seni Rupa & Desain Mode',
            address: 'Jl. Raya Plakpak Barat No. 8, Pegantenan',
            join_year: '2017',
            employment_status: 'Guru Tetap Yayasan (GTY)',
            rfid_uid: 'G4:23:66:5A',
            weekly_hours: 24,
            photo: null,
        },
        {
            id: 'gur-005',
            nip: '198511052012011005',
            niy: 'AM-2012-042',
            name: 'Drs. H. Moh. Hasan Basri, M.Pd.I.',
            gender: 'L',
            homebase: 'Lintas Unit Pa/Pi',
            type: 'Guru Muatan Nasional',
            subject: 'Pendidikan Agama & Budi Pekerti',
            role: 'Koordinator Pembinaan Karakter SMK',
            phone: '0813-5566-7788',
            sso_account: 'hasan.basri@almujtama.sch.id',
            status: 'Aktif Mengajar',
            cross_campus: true,
            birth_place: 'Pamekasan, Jawa Timur',
            birth_date: '05 November 1985',
            education: 'S2 Pendidikan Agama Islam',
            address: 'Kompleks Perumahan Guru Blok A-05, Pegantenan, Pamekasan',
            join_year: '2012',
            employment_status: 'Guru Tetap Yayasan (GTY)',
            rfid_uid: 'G5:00:11:9E',
            weekly_hours: 18,
            photo: null,
        },
        {
            id: 'gur-006',
            nip: '199307252020122006',
            niy: 'AM-2020-138',
            name: 'Ustazah Fatimah Azzahra, S.Psi.',
            gender: 'P',
            homebase: 'SMK Putri',
            type: 'Konselor BP / BK',
            subject: 'Bimbingan Konseling & Karir',
            role: 'Konselor BK Putri & BKK Karir',
            phone: '0896-1234-5678',
            sso_account: 'fatimah.azzahra@almujtama.sch.id',
            status: 'Aktif Mengajar',
            cross_campus: false,
            birth_place: 'Malang, Jawa Timur',
            birth_date: '25 Juli 1993',
            education: 'S1 Psikologi Pendidikan',
            address: 'Perumahan Guru Putri Blok A-01, Pegantenan',
            join_year: '2020',
            employment_status: 'Guru Tetap Yayasan (GTY)',
            rfid_uid: 'G6:91:30:AA',
            weekly_hours: 20,
            photo: null,
        },
    ],
    teacherAttendanceSample: [
        { date: '01 Des 2026', tap_in: '06:45:10', tap_out: '14:35:00', terminal: 'Gate Guru & Staf Putra', status: 'Hadir Tepat Waktu' },
        { date: '30 Nov 2026', tap_in: '06:51:22', tap_out: '14:40:15', terminal: 'Gate Guru & Staf Putra', status: 'Hadir Tepat Waktu' },
        { date: '29 Nov 2026', tap_in: '07:12:04', tap_out: '14:22:30', terminal: 'Gate Utama SMK Putri #01', status: 'Lintas Unit Pa/Pi Aktif' },
    ],
    teacherAssignments: [
        {
            teacher: 'Ahmad Fauzi, S.Kom., M.T.',
            homebase: 'SMK Putra',
            morning_slot: {
                campus: 'Unit SMK Putra',
                time: '07:30 - 09:45 WIB',
                subject: 'Pemrograman Web & Mobile (XII PPLG 1)',
                room: 'Lab PPLG Putra 1',
            },
            afternoon_slot: {
                campus: 'Unit SMK Putri',
                time: '10:30 - 12:45 WIB',
                subject: 'Basis Data & Gim 2D (XI PPLG 2)',
                room: 'Lab PPLG Putri',
            },
            notes: 'Wajib tap RFID di Gate SMK Putra (pagi) dan Gate SMK Putri (siang).',
        },
        {
            teacher: 'Siti Nurhaliza, S.Pd.',
            homebase: 'SMK Putri',
            morning_slot: {
                campus: 'Unit SMK Putri',
                time: '07:30 - 09:45 WIB',
                subject: 'Bahasa Inggris (X TBS 1)',
                room: 'Ruang 104 Putri',
            },
            afternoon_slot: {
                campus: 'Unit SMK Putra',
                time: '10:00 - 12:15 WIB',
                subject: 'Bahasa Inggris Teknik (XII PPLG 1)',
                room: 'Ruang 202 Putra',
            },
            notes: 'Perpindahan antar gedung unit Putra & Putri dengan dispensasi 15 menit waktu transit.',
        },
        {
            teacher: 'Drs. H. Moh. Hasan Basri, M.Pd.I.',
            homebase: 'Lintas Unit Pa/Pi',
            morning_slot: {
                campus: 'Unit SMK Putra',
                time: '07:00 - 09:15 WIB',
                subject: 'Pendidikan Agama & Budi Pekerti (X PPLG 1)',
                room: 'Ruang Teori 105 Putra',
            },
            afternoon_slot: {
                campus: 'Unit SMK Putri',
                time: '10:00 - 12:15 WIB',
                subject: 'Pendidikan Agama & Budi Pekerti (XI TBS 1)',
                room: 'Ruang Teori 204 Putri',
            },
            notes: 'Penugasan lintas unit SMK Putra dan SMK Putri pada jam tatap muka terjadwal.',
        },
    ],
    waliClasses: [
        { id: 'wl-01', class: 'X PPLG 1', campus: 'SMK Putra', wali: 'Bahrudin, S.Kom.', students: 32, bk: 'Ust. Ilham Wahyudi, S.Psi.', sk_number: 'SK-WK/2026/001', period: '2026/2027' },
        { id: 'wl-02', class: 'XI PPLG 1', campus: 'SMK Putra', wali: 'Budi Santoso, S.T.', students: 30, bk: 'Ust. Ilham Wahyudi, S.Psi.', sk_number: 'SK-WK/2026/002', period: '2026/2027' },
        { id: 'wl-03', class: 'XII PPLG 1', campus: 'SMK Putra', wali: 'Ahmad Fauzi, S.Kom., M.T.', students: 32, bk: 'Ust. Ilham Wahyudi, S.Psi.', sk_number: 'SK-WK/2026/003', period: '2026/2027' },
        { id: 'wl-04', class: 'X PPLG 2', campus: 'SMK Putri', wali: 'Siti Aminah, M.Kom.', students: 28, bk: 'Ustazah Fatimah Azzahra, S.Psi.', sk_number: 'SK-WK/2026/004', period: '2026/2027' },
        { id: 'wl-05', class: 'XI PPLG 2', campus: 'SMK Putri', wali: 'Siti Nurhaliza, S.Pd.', students: 29, bk: 'Ustazah Fatimah Azzahra, S.Psi.', sk_number: 'SK-WK/2026/005', period: '2026/2027' },
        { id: 'wl-06', class: 'XII PPLG 2', campus: 'SMK Putri', wali: 'Rina Kurniawati, S.Pd.', students: 27, bk: 'Ustazah Fatimah Azzahra, S.Psi.', sk_number: 'SK-WK/2026/006', period: '2026/2027' },
        { id: 'wl-07', class: 'X TBS 1', campus: 'SMK Putri', wali: 'Nur Lailatul, S.Pd.', students: 26, bk: 'Ustazah Fatimah Azzahra, S.Psi.', sk_number: 'SK-WK/2026/007', period: '2026/2027' },
        { id: 'wl-08', class: 'XI TBS 1', campus: 'SMK Putri', wali: 'Fatimah Zahra, M.Pd.', students: 25, bk: 'Ustazah Fatimah Azzahra, S.Psi.', sk_number: 'SK-WK/2026/008', period: '2026/2027' },
        { id: 'wl-09', class: 'XII TBS 1', campus: 'SMK Putri', wali: 'Dewi Sartika, S.Sn.', students: 28, bk: 'Ustazah Fatimah Azzahra, S.Psi.', sk_number: 'SK-WK/2026/009', period: '2026/2027' },
    ],
    staffMembers: [
        {
            id: 'stf-001',
            name: 'H. Mulyadi, S.E.',
            position: 'Kepala Tata Usaha & Keuangan',
            unit: 'Administrasi Pusat',
            role: 'Super Administrator (SSO)',
            campus: 'Kantor Pusat SMK',
            phone: '0812-9988-1122',
            rfid: 'ST-001-A1',
            status: 'Aktif',
        },
        {
            id: 'stf-002',
            name: 'Agus Priyono, S.Kom.',
            position: 'Staff IT & Administrator Data Center',
            unit: 'Pusat Data & Jaringan',
            role: 'Admin Sistem & API Gateway',
            campus: 'Server Room Pusat',
            phone: '0813-7766-5544',
            rfid: 'ST-002-B2',
            status: 'Aktif',
        },
        {
            id: 'stf-003',
            name: 'Nur Hasanah, S.Pd.',
            position: 'Operator Dapodik & Presensi',
            unit: 'Bidang Akademik',
            role: 'Operator Data Siswa & RFID',
            campus: 'Unit SMK Putra & Putri',
            phone: '0822-3344-5566',
            rfid: 'ST-003-C3',
            status: 'Aktif',
        },
        {
            id: 'stf-004',
            name: 'Komandan Subhan',
            position: 'Koordinator Keamanan & Gerbang',
            unit: 'Satpam & Keamanan Gerbang',
            role: 'Operator Terminal Gate RFID',
            campus: 'Pos Gerbang Utama Putra',
            phone: '0877-6655-4433',
            rfid: 'ST-004-D4',
            status: 'Bertugas',
        },
        {
            id: 'stf-005',
            name: 'Drs. Ridwan Al-Mansyur',
            position: 'Kepala Perpustakaan & Arsip Kurikulum',
            unit: 'Perpustakaan & Sumber Belajar',
            role: 'Pengelola Katalog & Mutasi Siswa',
            campus: 'Unit SMK Putra',
            phone: '0852-1122-3344',
            rfid: 'ST-005-E5',
            status: 'Aktif',
        },
        {
            id: 'stf-006',
            name: "Halimah As-Sa'diyah, S.T.",
            position: 'Teknisi Laboratorium & Sarpras',
            unit: 'Bengkel Kejuruan & Sarpras',
            role: 'Pengelola Lab Kejuruan & Inventaris',
            campus: 'Unit SMK Putri',
            phone: '0898-7788-9900',
            rfid: 'ST-006-F6',
            status: 'Aktif',
        },
    ],
};

const civitasSlice = createSlice({
    name: 'civitas',
    initialState,
    reducers: {
        addStudent(state, action) {
            state.students.unshift(action.payload);
            state.stats.total_siswa += 1;
            if (action.payload.campus === 'Putra') state.stats.siswa_putra += 1;
            else state.stats.siswa_putri += 1;
        },
        updateStudent(state, action) {
            const { id, changes } = action.payload;
            state.students = state.students.map((item) => (item.id === id ? { ...item, ...changes } : item));
        },
        removeStudent(state, action) {
            state.students = state.students.filter((item) => item.id !== action.payload);
        },
        promoteStudentsToRombel(state, action) {
            const { studentIds = [], targetRombel, targetMajor } = action.payload;
            const idSet = new Set(studentIds);
            state.students = state.students.map((student) =>
                idSet.has(student.id)
                    ? {
                        ...student,
                        rombel: targetRombel,
                        major: targetMajor || student.major,
                    }
                    : student,
            );
        },
        graduateStudentsBatch(state, action) {
            const { studentIds = [], generationLabel = 'Angkatan 2026' } = action.payload;
            const idSet = new Set(studentIds);
            state.students = state.students.map((student) =>
                idSet.has(student.id)
                    ? {
                        ...student,
                        status: 'Lulus / Alumni',
                    }
                    : student,
            );
            state.stats.alumni_lulus += studentIds.length;
            if (studentIds.length > 0 && state.alumniHighlights.length > 0) {
                state.alumniHighlights.unshift({
                    generation: generationLabel,
                    total_graduated: studentIds.length,
                    kerja: 'Terdata BKK & DUDI',
                    kuliah: 'Terdata SNBP/SNBT & PTKIN',
                    wirausaha: 'Wirausaha Mandiri',
                });
            }
        },
        addTeacher(state, action) {
            state.teachers.unshift(action.payload);
            state.stats.total_guru += 1;
        },
        updateTeacher(state, action) {
            const { id, changes } = action.payload;
            state.teachers = state.teachers.map((item) => (item.id === id ? { ...item, ...changes } : item));
        },
        removeTeacher(state, action) {
            state.teachers = state.teachers.filter((item) => item.id !== action.payload);
        },
        addRfidCard(state, action) {
            state.rfidCards.unshift(action.payload);
            state.stats.rfid_terdaftar += 1;
        },
        updateRfidCard(state, action) {
            const { uid, changes } = action.payload;
            state.rfidCards = state.rfidCards.map((c) => (c.uid === uid ? { ...c, ...changes } : c));
        },
        unlinkRfidCard(state, action) {
            const uid = action.payload;
            state.rfidCards = state.rfidCards.map((c) =>
                c.uid === uid
                    ? {
                        ...c,
                        owner: 'Kartu Cadangan Standby',
                        role: 'Cadangan Standby',
                        campus: 'Data Center Pusat',
                        status: 'Belum Ditautkan',
                        block_reason: '',
                    }
                    : c,
            );
        },
        addMutation(state, action) {
            const payload = action.payload;
            state.mutations.unshift(payload);
            if (payload.type === 'Mutasi Masuk') {
                state.stats.mutasi_masuk += 1;
                if (payload.newStudent) {
                    state.students.unshift(payload.newStudent);
                    state.stats.total_siswa += 1;
                    if (payload.newStudent.campus === 'Putra') state.stats.siswa_putra += 1;
                    else state.stats.siswa_putri += 1;
                }
            } else if (payload.type === 'Mutasi Keluar') {
                state.stats.mutasi_keluar += 1;
                if (payload.studentId) {
                    state.students = state.students.map((s) =>
                        s.id === payload.studentId ? { ...s, status: 'Mutasi Keluar' } : s,
                    );
                }
            } else if (payload.type === 'Pindah Rombel' && payload.studentId && payload.nextRombel) {
                state.students = state.students.map((s) =>
                    s.id === payload.studentId
                        ? { ...s, rombel: payload.nextRombel, campus: payload.nextCampus || s.campus }
                        : s,
                );
            }
        },
        saveWaliPlotting(state, action) {
            const entry = action.payload;
            const exists = state.waliClasses.some((item) => item.id === entry.id || item.class === entry.class);
            if (exists) {
                state.waliClasses = state.waliClasses.map((item) =>
                    item.id === entry.id || item.class === entry.class ? { ...item, ...entry } : item,
                );
            } else {
                state.waliClasses.unshift(entry);
            }
            if (entry.class && entry.wali) {
                state.students = state.students.map((s) =>
                    s.rombel === entry.class ? { ...s, homeroom_teacher: entry.wali } : s,
                );
            }
        },
        removeWaliPlotting(state, action) {
            const idOrClass = action.payload;
            state.waliClasses = state.waliClasses.filter((item) => item.id !== idOrClass && item.class !== idOrClass);
        },
        addTeacherAssignment(state, action) {
            const item = action.payload;
            const idx = state.teacherAssignments.findIndex((t) => t.teacher === item.teacher);
            if (idx >= 0) {
                state.teacherAssignments[idx] = item;
            } else {
                state.teacherAssignments.unshift(item);
                state.stats.guru_lintas_unit += 1;
            }
        },
        addStaff(state, action) {
            state.staffMembers.unshift(action.payload);
            state.stats.total_staf += 1;
        },
        updateStaff(state, action) {
            const { id, changes } = action.payload;
            state.staffMembers = state.staffMembers.map((item) => (item.id === id ? { ...item, ...changes } : item));
        },
        removeStaff(state, action) {
            state.staffMembers = state.staffMembers.filter((item) => item.id !== action.payload);
            state.stats.total_staf = Math.max(0, state.stats.total_staf - 1);
        },
        setStudentPageCache(state, action) {
            const { cacheKey, items, meta, summary, classOptions } = action.payload;
            state.studentCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.studentCache.summary = summary;
            if (Array.isArray(classOptions) && classOptions.length > 0) {
                state.studentCache.classOptions = classOptions;
            }
        },
        setStudentDetailCache(state, action) {
            const { key, detail } = action.payload;
            state.studentCache.details[String(key)] = detail;
            if (detail?.id) {
                state.studentCache.details[String(detail.id)] = detail;
            }
        },
        resetStudentCache(state) {
            state.studentCache.pages = {};
            state.studentCache.details = {};
        },
        patchStudentAfterMutation(state, action) {
            const { summary, detail, deletedId } = action.payload;
            if (summary) state.studentCache.summary = summary;
            if (deletedId) {
                delete state.studentCache.details[String(deletedId)];
            } else if (detail?.id) {
                state.studentCache.details[String(detail.id)] = detail;
            }
            state.studentCache.pages = {};
        },
        setRfidPageCache(state, action) {
            const { cacheKey, items, meta, summary, studentOptions, deviceOptions } = action.payload;
            state.rfidCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.rfidCache.summary = summary;
            if (Array.isArray(studentOptions)) state.rfidCache.studentOptions = studentOptions;
            if (Array.isArray(deviceOptions)) state.rfidCache.deviceOptions = deviceOptions;
        },
        setRfidDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.rfidCache.details[String(id)] = detail;
        },
        patchRfidAfterMutation(state, action) {
            const { summary, detail } = action.payload;
            if (summary) state.rfidCache.summary = summary;
            if (detail?.id) {
                state.rfidCache.details[String(detail.id)] = detail;
            }
            state.rfidCache.pages = {};
            state.studentCache.pages = {};
        },
        setMutationPageCache(state, action) {
            const { cacheKey, items, meta, summary, alumniHighlights, activeStudentOptions, classOptions } = action.payload;
            state.mutationCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.mutationCache.summary = summary;
            if (Array.isArray(alumniHighlights)) state.mutationCache.alumniHighlights = alumniHighlights;
            if (Array.isArray(activeStudentOptions)) state.mutationCache.activeStudentOptions = activeStudentOptions;
            if (Array.isArray(classOptions)) state.mutationCache.classOptions = classOptions;
        },
        setMutationDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.mutationCache.details[String(id)] = detail;
        },
        patchMutationAfterMutation(state, action) {
            const { summary, detail } = action.payload;
            if (summary) state.mutationCache.summary = summary;
            if (detail?.id) {
                state.mutationCache.details[String(detail.id)] = detail;
            }
            state.mutationCache.pages = {};
            state.studentCache.pages = {};
            state.studentCache.details = {};
        },
        setTeacherPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.teacherCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.teacherCache.summary = summary;
        },
        setTeacherDetailCache(state, action) {
            const { key, detail } = action.payload;
            state.teacherCache.details[String(key)] = detail;
            if (detail?.id) {
                state.teacherCache.details[String(detail.id)] = detail;
            }
        },
        patchTeacherAfterMutation(state, action) {
            const { summary, detail, deletedId } = action.payload;
            if (summary) state.teacherCache.summary = summary;
            if (deletedId) {
                delete state.teacherCache.details[String(deletedId)];
            } else if (detail?.id) {
                state.teacherCache.details[String(detail.id)] = detail;
            }
            state.teacherCache.pages = {};
        },
        setTeacherAssignmentPageCache(state, action) {
            const { cacheKey, items, meta, summary, teacherOptions } = action.payload;
            state.teacherAssignmentCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.teacherAssignmentCache.summary = summary;
            if (Array.isArray(teacherOptions)) state.teacherAssignmentCache.teacherOptions = teacherOptions;
        },
        setTeacherAssignmentDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.teacherAssignmentCache.details[String(id)] = detail;
        },
        patchTeacherAssignmentAfterMutation(state, action) {
            const { summary, detail } = action.payload;
            if (summary) state.teacherAssignmentCache.summary = summary;
            if (detail?.id) state.teacherAssignmentCache.details[String(detail.id)] = detail;
            state.teacherAssignmentCache.pages = {};
            state.teacherCache.pages = {};
        },
        setWaliBkPageCache(state, action) {
            const { cacheKey, items, meta, summary, classOptions, academicYearOptions, teacherOptions } = action.payload;
            state.waliBkCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.waliBkCache.summary = summary;
            if (Array.isArray(classOptions)) state.waliBkCache.classOptions = classOptions;
            if (Array.isArray(academicYearOptions)) state.waliBkCache.academicYearOptions = academicYearOptions;
            if (Array.isArray(teacherOptions)) state.waliBkCache.teacherOptions = teacherOptions;
        },
        setWaliBkDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.waliBkCache.details[String(id)] = detail;
        },
        patchWaliBkAfterMutation(state, action) {
            const { summary, detail, deletedId } = action.payload;
            if (summary) state.waliBkCache.summary = summary;
            if (deletedId) {
                delete state.waliBkCache.details[String(deletedId)];
            } else if (detail?.id) {
                state.waliBkCache.details[String(detail.id)] = detail;
            }
            state.waliBkCache.pages = {};
        },
        setStaffPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.staffCache.pages[cacheKey] = { items, meta, cachedAt: Date.now() };
            if (summary) state.staffCache.summary = summary;
        },
        setStaffDetailCache(state, action) {
            const { id, key, detail } = action.payload;
            const resolvedKey = key ?? id;
            if (resolvedKey !== undefined && resolvedKey !== null) {
                state.staffCache.details[String(resolvedKey)] = detail;
            }
            if (detail?.id) {
                state.staffCache.details[String(detail.id)] = detail;
            }
        },
        patchStaffAfterMutation(state, action) {
            const { summary, detail, deletedId } = action.payload;
            if (summary) state.staffCache.summary = summary;
            if (deletedId) {
                delete state.staffCache.details[String(deletedId)];
            } else if (detail?.id) {
                state.staffCache.details[String(detail.id)] = detail;
            }
            state.staffCache.pages = {};
        },
    },
});

export const {
    addStudent,
    updateStudent,
    removeStudent,
    promoteStudentsToRombel,
    graduateStudentsBatch,
    addTeacher,
    updateTeacher,
    removeTeacher,
    addRfidCard,
    updateRfidCard,
    unlinkRfidCard,
    addMutation,
    saveWaliPlotting,
    removeWaliPlotting,
    addTeacherAssignment,
    addStaff,
    updateStaff,
    removeStaff,
    setStudentPageCache,
    setStudentDetailCache,
    patchStudentAfterMutation,
    resetStudentCache,
    setRfidPageCache,
    setRfidDetailCache,
    patchRfidAfterMutation,
    setMutationPageCache,
    setMutationDetailCache,
    patchMutationAfterMutation,
    setTeacherPageCache,
    setTeacherDetailCache,
    patchTeacherAfterMutation,
    setTeacherAssignmentPageCache,
    setTeacherAssignmentDetailCache,
    patchTeacherAssignmentAfterMutation,
    setWaliBkPageCache,
    setWaliBkDetailCache,
    patchWaliBkAfterMutation,
    setStaffPageCache,
    setStaffDetailCache,
    patchStaffAfterMutation,
} = civitasSlice.actions;

export default civitasSlice.reducer;