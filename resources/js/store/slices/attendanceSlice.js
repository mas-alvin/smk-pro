import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    ruleCache: { pages: {}, summary: {} },
    autoRuleCache: { pages: {}, details: {}, summary: {}, personOptions: [] },
    dailyAttendanceCache: { pages: {}, details: {}, summaryByScope: {}, personOptions: [] },
    gateEventCache: { pages: {}, devices: [], summary: {} },
    notificationCache: { pages: {}, details: {}, summary: {} },
    lessonScheduleCache: { pages: {}, summary: {} },
    lessonMeetingCache: { bySubject: {}, meetingDetail: {} },
    bkFollowUpCache: { pages: {}, details: {}, summary: {}, studentOptions: [] },
    dashboardLiveCache: { loaded: false, metrics: null, recentActivities: null, recentStudents: null },
    dashboardMetrics: {
        total_students: 108,
        boarders_count: 86,
        day_students_count: 22,
        attendance_rate: '96.8%',
        dorm_rooms: 10,
        active_permits: 2,
        active_classes: 18,
        gate_taps_today: 532,
    },
    rombelObservations: [
        { program: 'PPLG', rombel: 'X PPLG 1', gender: 'Putra', attendance: 97.4, students: 32, points: 45 },
        { program: 'PPLG', rombel: 'XI PPLG 1', gender: 'Putra', attendance: 95.8, students: 30, points: 44 },
        { program: 'PPLG', rombel: 'XII PPLG 1', gender: 'Putra', attendance: 96.2, students: 32, points: 60 },
        { program: 'PPLG', rombel: 'X PPLG 2', gender: 'Putri', attendance: 98.2, students: 28, points: 52 },
        { program: 'PPLG', rombel: 'XI PPLG 2', gender: 'Putri', attendance: 97.6, students: 29, points: 55 },
        { program: 'PPLG', rombel: 'XII PPLG 2', gender: 'Putri', attendance: 99.1, students: 27, points: 75 },
        { program: 'TBS', rombel: 'X TBS 1', gender: 'Putri', attendance: 98.1, students: 26, points: 68 },
        { program: 'TBS', rombel: 'XI TBS 1', gender: 'Putri', attendance: 96.4, students: 25, points: 58 },
        { program: 'TBS', rombel: 'XII TBS 1', gender: 'Putri', attendance: 97.5, students: 28, points: 62 },
    ],
    programDistribution: [
        { program: 'PPLG (Putra)', label: 'Pengembangan Perangkat Lunak & Gim (Putra)', male: 94, female: 0, attendanceRate: 96, lateRate: 4, achievementPoints: 185, violationPoints: 35 },
        { program: 'PPLG (Putri)', label: 'Pengembangan Perangkat Lunak & Gim (Putri)', male: 0, female: 84, attendanceRate: 98, lateRate: 2, achievementPoints: 195, violationPoints: 18 },
        { program: 'TBS (Putri)', label: 'Tata Busana (Khusus Putri)', male: 0, female: 79, attendanceRate: 97, lateRate: 3, achievementPoints: 170, violationPoints: 15 },
    ],
    attendanceBreakdown: [
        { label: 'Hadir Tepat Waktu', unitLabel: 'Tepat Waktu', value: 468, color: '#059669' },
        { label: 'Izin / PKL Industri', unitLabel: 'PKL / Izin', value: 38, color: '#2563eb' },
        { label: 'Terlambat Tap', unitLabel: 'Terlambat', value: 14, color: '#f59e0b' },
        { label: 'Presensi Otomatis', unitLabel: 'Otomatis', value: 12, color: '#7c3aed' },
        { label: 'Belum Tap / Alpa', unitLabel: 'Alpa', value: 10, color: '#e11d48' },
    ],
    recentActivities: [
        { id: 'HIST-01', type: 'PRESENSI', title: 'Tap Masuk Gate Utama Putra #01', actor: 'Randi Pangalila Putra (XII RPL 1)', meta: '06:34:12 WIB • Tepat Waktu', href: '/presensi/timeline', time: '2 mnt lalu' },
        { id: 'HIST-02', type: 'PRESTASI', title: 'Juara 1 LKS Web Technologies (+50 Poin)', actor: 'Muhammad Zaky Al-Faruq (XII RPL 1)', meta: 'Diverifikasi Ahmad Fauzi, S.Kom', href: '/kesiswaan/prestasi', time: '18 mnt lalu' },
        { id: 'HIST-03', type: 'AKADEMIK', title: 'Jurnal Mapel Pemrograman Web (Pertemuan ke-12)', actor: 'Ahmad Fauzi, S.Kom • Lab RPL 1', meta: '31 Hadir • 1 Izin Lomba', href: '/presensi/mapel/MKB-RPL-01/pertemuan/12', time: '42 mnt lalu' },
        { id: 'HIST-04', type: 'PELANGGARAN', title: 'Terlambat Tap Gerbang Pagi (-10 Poin)', actor: 'Faris Dimas Hidayatullah (XI TKJ 1)', meta: 'Dalam Pembinaan Guru Piket', href: '/kesiswaan/pelanggaran', time: '1 jam lalu' },
        { id: 'HIST-05', type: 'PERIZINAN', title: 'Dispensasi Lomba LKS Provinsi Disetujui', actor: 'Waka Kesiswaan → Gerbang Otomatis', meta: 'Berlaku 01 Des – 03 Des 2026', href: '/kesiswaan/perizinan', time: '2 jam lalu' },
    ],
    recentStudents: [
        { id: 'sis-001', name: 'Randi Pangalila Putra', nis: '2011027', rombel: 'XII RPL 1', rfid: 'RFID-SMK-027', status: 'Aktif', initial: 'R' },
        { id: 'sis-002', name: 'Salsa Bila Ramadhani', nis: '2011028', rombel: 'XI TKJ 2', rfid: 'RFID-SMK-028', status: 'Aktif', initial: 'S' },
        { id: 'sis-003', name: 'Muhammad Zaky Al-Faruq', nis: '2011029', rombel: 'XII RPL 1', rfid: 'RFID-SMK-029', status: 'Tugas Luar', initial: 'M' },
        { id: 'sis-004', name: 'Aisyah Nurul Izzah', nis: '2011030', rombel: 'X TB 1', rfid: 'RFID-SMK-030', status: 'Aktif', initial: 'A' },
    ],
    monitoringStats: {
        attendance_rate: '97.2%',
        on_time: 518,
        late: 14,
        excused: 10,
    },
    monitoringRecords: [
        { id: 'ATT-2026-081', name: 'Randi Pangalila Putra', id_number: '2024001', role: 'Siswa (XII RPL 1)', campus: 'Putra', residence_type: 'Anak Kos', residence_detail: 'Kos Putra Pak Hendra (Kamar 04)', rfid_uid: 'E2:80:68:5A', tap_in: '06:24:18', tap_out: '16:05:22', gate: 'Gate Utama Putra #01', status: 'PRESENT', status_label: 'Tepat Waktu' },
        { id: 'ATT-2026-082', name: 'Salsa Bila Ramadhani', id_number: '2024002', role: 'Siswa (XI TKJ 2)', campus: 'Putri', residence_type: 'Reguler', residence_detail: 'Domisili Kecamatan Pegantenan', rfid_uid: 'C4:12:88:9F', tap_in: '-', tap_out: '-', gate: 'UKS Unit SMK Putri', status: 'SICK', status_label: 'Sakit (Disetujui)' },
        { id: 'ATT-2026-083', name: 'Muhammad Zaky Al-Faruq', id_number: '2024003', role: 'Siswa (XII RPL 1)', campus: 'Putra', residence_type: 'Reguler', residence_detail: 'Pulang Pergi (Orang Tua)', rfid_uid: 'A9:44:32:1B', tap_in: '-', tap_out: '-', gate: 'Tugas Dinas Luar', status: 'OFFICIAL_DUTY', status_label: 'Lomba LKS (Tugas Luar)' },
        { id: 'ATT-2026-084', name: 'Aisyah Putri Azzahra', id_number: '2024004', role: 'Siswa (X TB 1)', campus: 'Putri', residence_type: 'Anak Kos', residence_detail: 'Kos Putri Melati Bu Dewi (Kamar 07)', rfid_uid: 'F1:90:54:2C', tap_in: '06:31:05', tap_out: '15:45:10', gate: 'Gate Utama Putri #02', status: 'PRESENT', status_label: 'Tepat Waktu' },
        { id: 'ATT-2026-085', name: 'Faris Dimas Hidayatullah', id_number: '2024005', role: 'Siswa (XI TKJ 1)', campus: 'Putra', residence_type: 'Anak Kos', residence_detail: 'Kos Putra Pak Hendra (Kamar 02)', rfid_uid: 'D8:71:09:44', tap_in: '06:52:40', tap_out: '-', gate: 'Gate Utama Putra #02', status: 'LATE', status_label: 'Terlambat (+7 Mnt)' },
        { id: 'ATT-2026-086', name: 'Ahmad Fauzi, S.Kom., M.T.', id_number: '198804152015051001', role: 'Guru (Kaprog RPL)', campus: 'Putra', residence_type: 'Guru / Staf', residence_detail: 'Unit SMK Putra', rfid_uid: 'G1:88:22:90', tap_in: '06:15:30', tap_out: '16:30:11', gate: 'Gate Utama Putra #01', status: 'PRESENT', status_label: 'Tepat Waktu' },
        { id: 'ATT-2026-087', name: 'Siti Nurhaliza, S.Pd.', id_number: '198709222014042003', role: 'Guru (Bahasa Inggris)', campus: 'Putri', residence_type: 'Guru / Staf', residence_detail: 'Unit SMK Putri', rfid_uid: 'H9:33:41:2B', tap_in: '06:20:15', tap_out: '15:50:00', gate: 'Gate Utama Putri #01', status: 'PRESENT', status_label: 'Tepat Waktu' },
    ],
    dormResidents: [
        { id: 1, name: 'Randi Pangalila Putra', class: 'XII RPL 1', type: 'Anak Kos', location: 'Kos Putra Pak Hendra (Kamar 04)', curator: 'Bapak Hendra', status: 'PRESENT' },
        { id: 2, name: 'Salsa Bila Ramadhani', class: 'XI TKJ 2', type: 'Anak Kos', location: 'Kos Putri Melati Bu Dewi (Kamar 03)', curator: 'Ustadzah Aminah', status: 'SICK' },
        { id: 3, name: 'Aisyah Putri Azzahra', class: 'X TB 1', type: 'Anak Kos', location: 'Kos Putri Melati Bu Dewi (Kamar 07)', curator: 'Ibu Dewi', status: 'PRESENT' },
        { id: 4, name: 'Faris Dimas Hidayatullah', class: 'XI TKJ 1', type: 'Anak Kos', location: 'Kos Putra Pak Hendra (Kamar 02)', curator: 'Bapak Hendra', status: 'LATE' },
    ],
    terminals: [
        { code: 'GATE-PTRA-01', name: 'Gate Utama Putra (Inbound-01)', ip: '192.168.10.21', device_type: 'RFID 13.56 MHz + Barrier Gate Relay', status: 'ONLINE', last_ping: '2 detik yang lalu', today_taps: 312, location: 'Pos Satpam Gerbang Depan Putra' },
        { code: 'GATE-PTRA-02', name: 'Gate Utama Putra (Outbound-02)', ip: '192.168.10.22', device_type: 'RFID 13.56 MHz Mifare Reader', status: 'ONLINE', last_ping: '4 detik yang lalu', today_taps: 208, location: 'Pos Satpam Gerbang Keluar Putra' },
        { code: 'GATE-PTRI-01', name: 'Gate Utama Putri (Inbound-01)', ip: '192.168.20.15', device_type: 'RFID 13.56 MHz + Barrier Gate Relay', status: 'ONLINE', last_ping: '1 detik yang lalu', today_taps: 285, location: 'Pos Satpam Gerbang Unit SMK Putri' },
        { code: 'GATE-BENGKEL-01', name: 'Terminal Lab & Bengkel Terpadu', ip: '192.168.10.35', device_type: 'Mifare USB Desktop Card Terminal', status: 'ONLINE', last_ping: '10 detik yang lalu', today_taps: 142, location: 'Pos Piket Gedung Praktik Kejuruan' },
    ],
    recentGateTaps: [
        { name: 'Randi Pangalila Putra', role: 'Siswa - XII RPL 1', card_uid: 'E2:80:68:5A', time: '16:05:22', terminal: 'Gate Utama Putra #01', direction: 'OUT', gate_action: 'BARRIER_OPENED' },
        { name: 'Ahmad Fauzi, S.Kom.', role: 'Guru Kejuruan RPL', card_uid: 'G1:88:22:90', time: '16:01:10', terminal: 'Gate Utama Putra #01', direction: 'OUT', gate_action: 'BARRIER_OPENED' },
        { name: 'Aisyah Putri Azzahra', role: 'Siswa - X TB 1', card_uid: 'F1:90:54:2C', time: '15:45:10', terminal: 'Gate Utama Putri #01', direction: 'OUT', gate_action: 'BARRIER_OPENED' },
    ],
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
            activity: 'Piket Tata Laksana Lab RPL & Bengkel Pagi',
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
            student_meta: 'NIS 20260102 • X TKJ 1 • OSIS',
            activity: 'Piket Kebersihan & Persiapan Upacara Pagi',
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
            student_meta: 'NIS 2024002 • XI TKJ 2 • PMR',
            activity: 'Piket UKS & Pelayanan Kesehatan Siswa Putri',
            days: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
            start_date: '',
            end_date: '',
            is_forever: true,
            status_effect: 'Dispensasi Piket UKS Pagi (06:30–07:45)',
            active: true,
        },
        {
            id: 'AUTO-04',
            student_name: 'Ahmad Raziqin',
            student_meta: 'NIS 2024014 • X RPL 1 • Pramuka',
            activity: 'Piket Resepsionis & Tamu Sekolah',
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
            identity: 'NISN 0081234574 • XII TKJ 2',
            type: 'SISWA',
            uid: 'RF-9910023D',
            gate: 'GATE-PUTRA-01 (EARLY)',
            status: 'REJECTED',
            status_label: 'Ditolak: < 06:30 WIB',
            notif: 'Check-in minimal dibuka pukul 06:30 WIB',
        },
    ],
    studentDailyLogs: [
        { id: 'sis-001', name: 'Randi Pangalila Putra', nisn: '0081234567', className: 'XII PPLG 1', campus: 'Putra', residence: 'Reguler / Kos', tapIn: '06:34:12', tapOut: '15:12:04', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu', note: '' },
        { id: 'sis-002', name: 'Salsa Bila Ramadhani', nisn: '0081234568', className: 'XI PPLG 2', campus: 'Putri', residence: 'Reguler', tapIn: '-', tapOut: '-', status: 'LEAVE', statusLabel: 'Sakit (Disetujui)', note: 'Surat keterangan istirahat UKS' },
        { id: 'sis-005', name: 'Faris Dimas Hidayatullah', nisn: '0081234571', className: 'XI PPLG 1', campus: 'Putra', residence: 'Piket Sekolah', tapIn: 'AUTO (07:00)', tapOut: '-', status: 'AUTO', statusLabel: 'Presensi Otomatis', note: 'Piket Lab PPLG & Bengkel Pagi' },
        { id: 'sis-004', name: 'Aisyah Putri Azzahra', nisn: '0081234570', className: 'X TBS 1', campus: 'Putri', residence: 'Reguler', tapIn: '06:38:15', tapOut: '15:08:44', status: 'PRESENT', statusLabel: 'Hadir Tepat Waktu', note: '' },
        { id: 'sis-008', name: 'Bagus Setiawan', nisn: '0081234574', className: 'XII PPLG 1', campus: 'Putra', residence: 'Reguler', tapIn: '-', tapOut: '-', status: 'ABSENT', statusLabel: 'Belum Tap / Alpa', note: '' },
    ],
    teacherDailyLogs: [
        { id: 'td-1', name: 'Ahmad Fauzi, S.Kom., M.T.', nip: '198804152015051001 • Kaprog PPLG', campus: 'Unit SMK Putra', schedule: '07:30 – 09:45 WIB (XII PPLG 1)', tap: '06:38:10 WIB', status: 'Hadir • Jurnal Aktif' },
        { id: 'td-2', name: 'Ahmad Fauzi, S.Kom., M.T.', nip: '198804152015051001 • Pengampu SQL', campus: 'Unit SMK Putri', schedule: '10:30 – 12:45 WIB (XI PPLG 2)', tap: '-', status: 'Menunggu Tap Siang' },
        { id: 'td-3', name: 'Siti Nurhaliza, S.Pd.', nip: '198709222014042003 • B. Inggris', campus: 'Unit SMK Putri', schedule: '07:30 – 09:45 WIB (X TBS 1)', tap: '06:48:30 WIB', status: 'Hadir Tepat Waktu' },
        { id: 'td-4', name: 'Budi Santoso, S.T.', nip: '199201102019031002 • Pengampu Gim PPLG', campus: 'Unit SMK Putra', schedule: '07:30 – 11:00 WIB (XI PPLG 1)', tap: '06:42:05 WIB', status: 'Hadir Tepat Waktu' },
        { id: 'td-5', name: 'Dewi Sartika, S.Sn.', nip: '199003182017082004 • Kaprog TBS', campus: 'Unit SMK Putri', schedule: '07:30 – 10:30 WIB (X TBS 1)', tap: 'DINAS LUAR', status: 'Tugas Luar (Pameran Busana)' },
    ],
    notificationLogs: [
        { id: 'N-1', student: 'Faris Dimas (XI PPLG 1)', guardian: 'Bpk. Hendra (0812-3456-7890)', event: 'Terlambat 06:52', summary: 'Ananda Faris tercatat TERLAMBAT masuk pukul 06:52 WIB.', channel: 'WA', status: 'WA Terkirim' },
        { id: 'N-2', student: 'Randi Pangalila (XII PPLG 1)', guardian: 'H. Abdul Karim (App Wali)', event: 'Hadir 06:34', summary: 'Ananda Randi telah hadir tepat waktu di Unit SMK Putra pukul 06:34 WIB.', channel: 'APP', status: 'App Dibaca' },
        { id: 'N-3', student: 'Bagus Setiawan (XII PPLG 1)', guardian: 'Bpk. Slamet (0856-9911-2233)', event: 'Alpa Cutoff', summary: 'Ananda Bagus belum tercatat tap gerbang hingga 08:30 WIB.', channel: 'WA', status: 'WA Terkirim' },
        { id: 'N-4', student: 'Aisyah Putri (X TBS 1)', guardian: 'Ibu Kartika (App Wali)', event: 'Pulang 15:08', summary: 'Ananda Aisyah telah tap pulang di Gerbang Unit SMK Putri.', channel: 'APP', status: 'App Terkirim' },
    ],
    triggerSettings: {
        onTime: true,
        late: true,
        absentSubject: true,
    },
    bkStudentRecaps: [
        {
            id: 'BK-SIS-01',
            period: 'T.A. 2026/2027 • Semester Ganjil',
            name: 'Bagus Setiawan',
            nisn: '0081234574',
            rombel: 'XII PPLG 1',
            major: 'PPLG',
            campus: 'Putra',
            wali: 'Ahmad Fauzi, S.Kom., M.T.',
            counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            guardian_name: 'Bpk. Slamet (0856-9911-2233)',
            effective_days: 22,
            present: 14,
            late: 2,
            sick: 1,
            permit: 1,
            alpha: 4,
            consecutive_alpha: 3,
            bk_risk: 'CRITICAL',
            bk_status: 'Perlu Panggilan BK & Wali',
            last_follow_up: 'Surat Panggilan I dijadwalkan Des 2026',
        },
        {
            id: 'BK-SIS-02',
            period: 'T.A. 2026/2027 • Semester Ganjil',
            name: 'Faris Dimas Hidayatullah',
            nisn: '0081234571',
            rombel: 'XI PPLG 1',
            major: 'PPLG',
            campus: 'Putra',
            wali: 'Budi Santoso, S.T.',
            counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            guardian_name: 'Bpk. Hendra (0812-3456-7890)',
            effective_days: 22,
            present: 15,
            late: 5,
            sick: 0,
            permit: 1,
            alpha: 1,
            consecutive_alpha: 1,
            bk_risk: 'WARNING',
            bk_status: 'Pantauan Telat Berulang',
            last_follow_up: 'Konseling individu #1 (3 hari lalu)',
        },
        {
            id: 'BK-SIS-03',
            period: 'T.A. 2026/2027 • Semester Ganjil',
            name: 'Salsa Bila Ramadhani',
            nisn: '0081234568',
            rombel: 'XI PPLG 2',
            major: 'PPLG',
            campus: 'Putri',
            wali: 'Siti Nurhaliza, S.Pd.',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            guardian_name: 'Ibu Aminah (0813-8822-1190)',
            effective_days: 22,
            present: 16,
            late: 1,
            sick: 3,
            permit: 1,
            alpha: 1,
            consecutive_alpha: 0,
            bk_risk: 'WARNING',
            bk_status: 'Pantauan Kesehatan / UKS',
            last_follow_up: 'Koordinasi UKS Putri (Sakit berkala)',
        },
        {
            id: 'BK-SIS-04',
            period: 'T.A. 2026/2027 • Semester Ganjil',
            name: 'Nabila Syakirah',
            nisn: '0081234572',
            rombel: 'XII TBS 1',
            major: 'TBS',
            campus: 'Putri',
            wali: 'Dewi Sartika, S.Sn.',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            guardian_name: 'Ibu Sulastri (0853-4411-9088)',
            effective_days: 22,
            present: 15,
            late: 2,
            sick: 1,
            permit: 1,
            alpha: 3,
            consecutive_alpha: 2,
            bk_risk: 'CRITICAL',
            bk_status: 'Perlu Panggilan BK & Wali',
            last_follow_up: 'Menunggu konfirmasi orang tua',
        },
        {
            id: 'BK-SIS-05',
            period: 'T.A. 2026/2027 • Semester Ganjil',
            name: 'Randi Pangalila Putra',
            nisn: '0081234567',
            rombel: 'XII PPLG 1',
            major: 'PPLG',
            campus: 'Putra',
            wali: 'Ahmad Fauzi, S.Kom., M.T.',
            counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            guardian_name: 'H. Abdul Karim (0812-3456-7890)',
            effective_days: 22,
            present: 21,
            late: 0,
            sick: 0,
            permit: 1,
            alpha: 0,
            consecutive_alpha: 0,
            bk_risk: 'SAFE',
            bk_status: 'Disiplin Sangat Baik',
            last_follow_up: 'Tidak ada kendala BK',
        },
        {
            id: 'BK-SIS-06',
            period: 'T.A. 2026/2027 • Semester Ganjil',
            name: 'Aisyah Putri Azzahra',
            nisn: '0081234570',
            rombel: 'X TBS 1',
            major: 'TBS',
            campus: 'Putri',
            wali: 'Nur Lailatul, S.Pd.',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            guardian_name: 'Ibu Kartika (0852-7744-1290)',
            effective_days: 22,
            present: 21,
            late: 1,
            sick: 0,
            permit: 0,
            alpha: 0,
            consecutive_alpha: 0,
            bk_risk: 'SAFE',
            bk_status: 'Aman & Aktif',
            last_follow_up: 'Tidak ada kendala BK',
        },
        {
            id: 'BK-SIS-07',
            period: 'Desember 2026',
            name: 'Bagus Setiawan',
            nisn: '0081234574',
            rombel: 'XII PPLG 1',
            major: 'PPLG',
            campus: 'Putra',
            wali: 'Ahmad Fauzi, S.Kom., M.T.',
            counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            guardian_name: 'Bpk. Slamet (0856-9911-2233)',
            effective_days: 2,
            present: 1,
            late: 0,
            sick: 0,
            permit: 0,
            alpha: 1,
            consecutive_alpha: 1,
            bk_risk: 'WARNING',
            bk_status: 'Pemantauan Awal Desember',
            last_follow_up: 'Tap pagi dimonitor harian',
        },
        {
            id: 'BK-SIS-08',
            period: 'November 2026',
            name: 'Nabila Syakirah',
            nisn: '0081234572',
            rombel: 'XII TBS 1',
            major: 'TBS',
            campus: 'Putri',
            wali: 'Dewi Sartika, S.Sn.',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            guardian_name: 'Ibu Sulastri (0853-4411-9088)',
            effective_days: 21,
            present: 16,
            late: 2,
            sick: 1,
            permit: 0,
            alpha: 2,
            consecutive_alpha: 2,
            bk_risk: 'WARNING',
            bk_status: 'Dalam Pendampingan BK',
            last_follow_up: 'Home visit ringan oleh Wali & BK',
        },
    ],
    bkTeacherRecaps: [
        {
            id: 'BK-GRU-01',
            name: 'Ahmad Fauzi, S.Kom., M.T.',
            nip: '198804152015051001',
            role: 'Guru Kejuruan • Kaprog PPLG (Pa/Pi)',
            campus: 'Lintas Unit Pa/Pi',
            work_days: 22,
            on_time: 21,
            late: 0,
            official_duty: 1,
            unexcused: 0,
            journal_compliance: 100,
        },
        {
            id: 'BK-GRU-02',
            name: 'Siti Nurhaliza, S.Pd.',
            nip: '198709222014042003',
            role: 'Guru Bahasa Inggris (PPLG & TBS)',
            campus: 'Lintas Unit Pa/Pi',
            work_days: 22,
            on_time: 20,
            late: 1,
            official_duty: 1,
            unexcused: 0,
            journal_compliance: 95.5,
        },
        {
            id: 'BK-GRU-03',
            name: 'Budi Santoso, S.T.',
            nip: '199201102019031002',
            role: 'Guru Produktif PPLG Putra',
            campus: 'Unit SMK Putra',
            work_days: 22,
            on_time: 19,
            late: 2,
            official_duty: 0,
            unexcused: 1,
            journal_compliance: 90.9,
        },
        {
            id: 'BK-GRU-04',
            name: 'Dewi Sartika, S.Sn.',
            nip: '199003182017082004',
            role: 'Guru Kejuruan • Kaprog TBS Putri',
            campus: 'Unit SMK Putri',
            work_days: 22,
            on_time: 21,
            late: 0,
            official_duty: 1,
            unexcused: 0,
            journal_compliance: 100,
        },
        {
            id: 'BK-GRU-05',
            name: 'Ustazah Fatimah Azzahra, S.Psi.',
            nip: '199307252020122006',
            role: 'Guru Bimbingan Konseling (Putri)',
            campus: 'Unit SMK Putri',
            work_days: 22,
            on_time: 22,
            late: 0,
            official_duty: 0,
            unexcused: 0,
            journal_compliance: 100,
        },
        {
            id: 'BK-GRU-06',
            name: 'Ust. Ilham Wahyudi, S.Psi.',
            nip: '199402142021041007',
            role: 'Guru Bimbingan Konseling (Putra)',
            campus: 'Unit SMK Putra',
            work_days: 22,
            on_time: 21,
            late: 1,
            official_duty: 0,
            unexcused: 0,
            journal_compliance: 100,
        },
    ],
    bkClassRecaps: [
        {
            id: 'BK-KLS-01',
            rombel: 'XII PPLG 1',
            major: 'PPLG',
            campus: 'Putra',
            wali: 'Ahmad Fauzi, S.Kom., M.T.',
            counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            student_count: 32,
            present_pct: 92.8,
            total_alpha: 9,
            total_late: 11,
            priority_mapel: 'MKB-RPL-01',
            bk_recommendation: 'Bimbingan Klasikal & Evaluasi Persiapan Uji Kompetensi PPLG',
        },
        {
            id: 'BK-KLS-02',
            rombel: 'XI PPLG 1',
            major: 'PPLG',
            campus: 'Putra',
            wali: 'Budi Santoso, S.T.',
            counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            student_count: 30,
            present_pct: 94.2,
            total_alpha: 6,
            total_late: 14,
            priority_mapel: 'MKB-RPL-02',
            bk_recommendation: 'Pembinaan Keterlambatan Pagi Siswa Kos PPLG',
        },
        {
            id: 'BK-KLS-03',
            rombel: 'XI PPLG 2',
            major: 'PPLG',
            campus: 'Putri',
            wali: 'Siti Nurhaliza, S.Pd.',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            student_count: 29,
            present_pct: 96.4,
            total_alpha: 3,
            total_late: 4,
            priority_mapel: 'MKB-RPL-02',
            bk_recommendation: 'Pantauan Kesehatan & Izin UKS Putri',
        },
        {
            id: 'BK-KLS-04',
            rombel: 'XII TBS 1',
            major: 'TBS',
            campus: 'Putri',
            wali: 'Dewi Sartika, S.Sn.',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            student_count: 28,
            present_pct: 93.6,
            total_alpha: 7,
            total_late: 6,
            priority_mapel: 'MKB-TB-01',
            bk_recommendation: 'Konseling Kedisiplinan & Sinkronisasi Jadwal Magang TBS',
        },
        {
            id: 'BK-KLS-05',
            rombel: 'X TBS 1',
            major: 'TBS',
            campus: 'Putri',
            wali: 'Nur Lailatul, S.Pd.',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            student_count: 26,
            present_pct: 98.1,
            total_alpha: 1,
            total_late: 2,
            priority_mapel: 'MKB-TB-01',
            bk_recommendation: 'Stabil — Terus Dipertahankan',
        },
    ],
    bkFollowUps: [
        {
            id: 'FU-BK-01',
            student_name: 'Faris Dimas Hidayatullah',
            rombel: 'XI PPLG 1',
            campus: 'Putra',
            action_type: 'Konseling Individu',
            counselor: 'Ust. Ilham Wahyudi, S.Psi. (BK)',
            notes: 'Siswa diingatkan terkait ketepatan tap masuk sebelum 07:00 WIB.',
            created_at: '29 Nov 2026 • 10:15 WIB',
            notify_guardian: true,
        },
        {
            id: 'FU-BK-02',
            student_name: 'Nabila Syakirah',
            rombel: 'XII TBS 1',
            campus: 'Putri',
            action_type: 'Koordinasi Wali & Kesehatan',
            counselor: 'Ustazah Fatimah Azzahra, S.Psi. (BK)',
            notes: 'Konfirmasi alasan pulang awal dan penyesuaian jadwal praktik studio TBS.',
            created_at: '01 Des 2026 • 09:30 WIB',
            notify_guardian: true,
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
        addManualMonitoringRecord(state, action) {
            state.monitoringRecords.unshift(action.payload);
            if (action.payload.status === 'PRESENT') state.monitoringStats.on_time += 1;
            else if (action.payload.status === 'LATE') state.monitoringStats.late += 1;
            else state.monitoringStats.excused += 1;
        },
        correctStudentDailyLog(state, action) {
            const { id, status, statusLabel, note, tapIn } = action.payload;
            state.studentDailyLogs = state.studentDailyLogs.map((row) =>
                row.id === id
                    ? { ...row, status, statusLabel, note: note ?? row.note, tapIn: tapIn ?? row.tapIn }
                    : row,
            );
        },
        correctTeacherDailyLog(state, action) {
            const { id, status, tap } = action.payload;
            state.teacherDailyLogs = state.teacherDailyLogs.map((row) =>
                row.id === id ? { ...row, status, tap: tap ?? row.tap } : row,
            );
        },
        addManualGateTap(state, action) {
            const { tap, terminalCode } = action.payload;
            state.recentGateTaps.unshift(tap);
            state.terminals = state.terminals.map((t) =>
                t.code === terminalCode ? { ...t, today_taps: (t.today_taps || 0) + 1, last_ping: 'Baru saja' } : t,
            );
        },
        sendBatchNotifications(state, action) {
            const items = Array.isArray(action.payload) ? action.payload : [action.payload];
            items.forEach((item) => {
                if (item) state.notificationLogs.unshift(item);
            });
        },
        updateTriggerSettings(state, action) {
            state.triggerSettings = { ...state.triggerSettings, ...action.payload };
        },
        recordBkFollowUp(state, action) {
            const { recapId, followUp, bkStatus, bkRisk } = action.payload;
            state.bkFollowUps.unshift(followUp);
            state.bkStudentRecaps = state.bkStudentRecaps.map((row) =>
                row.id === recapId
                    ? {
                        ...row,
                        bk_status: bkStatus || 'Dalam Pendampingan BK',
                        bk_risk: bkRisk || row.bk_risk,
                        last_follow_up: `${followUp.action_type} (${followUp.created_at})`,
                    }
                    : row,
            );
        },
        setRulePageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.ruleCache.pages[cacheKey] = { items, meta };
            if (summary) state.ruleCache.summary = summary;
        },
        invalidateRuleCache(state, action) {
            state.ruleCache.pages = {};
            if (action.payload?.summary) state.ruleCache.summary = action.payload.summary;
        },
        setAutoRulePageCache(state, action) {
            const { cacheKey, items, meta, summary, personOptions } = action.payload;
            state.autoRuleCache.pages[cacheKey] = { items, meta };
            if (summary) state.autoRuleCache.summary = summary;
            if (personOptions) state.autoRuleCache.personOptions = personOptions;
        },
        setAutoRuleDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.autoRuleCache.details[id] = detail;
        },
        invalidateAutoRuleCache(state, action) {
            state.autoRuleCache.pages = {};
            if (action.payload?.summary) state.autoRuleCache.summary = action.payload.summary;
        },
        setDailyAttendancePageCache(state, action) {
            const { cacheKey, scope, items, meta, summary, personOptions } = action.payload;
            state.dailyAttendanceCache.pages[cacheKey] = { items, meta };
            if (summary) state.dailyAttendanceCache.summaryByScope[scope || 'all'] = summary;
            if (personOptions) state.dailyAttendanceCache.personOptions = personOptions;
        },
        setDailyAttendanceDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.dailyAttendanceCache.details[id] = detail;
        },
        invalidateDailyAttendanceCache(state) {
            state.dailyAttendanceCache.pages = {};
        },
        setGateEventPageCache(state, action) {
            const { cacheKey, items, meta, devices, summary } = action.payload;
            state.gateEventCache.pages[cacheKey] = { items, meta };
            if (devices) state.gateEventCache.devices = devices;
            if (summary) state.gateEventCache.summary = summary;
        },
        invalidateGateEventCache(state) {
            state.gateEventCache.pages = {};
        },
        setNotificationPageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.notificationCache.pages[cacheKey] = { items, meta };
            if (summary) state.notificationCache.summary = summary;
        },
        setNotificationDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.notificationCache.details[id] = detail;
        },
        invalidateNotificationCache(state, action) {
            state.notificationCache.pages = {};
            if (action.payload?.summary) state.notificationCache.summary = action.payload.summary;
        },
        setLessonSchedulePageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.lessonScheduleCache.pages[cacheKey] = { items, meta };
            if (summary) state.lessonScheduleCache.summary = summary;
        },
        setLessonMeetingListCache(state, action) {
            const { subjectCode, items, meta, schedules, summary } = action.payload;
            state.lessonMeetingCache.bySubject[subjectCode] = { items, meta, schedules, summary };
        },
        invalidateLessonMeetingCache(state, action) {
            const { subjectCode } = action.payload || {};
            if (subjectCode) {
                delete state.lessonMeetingCache.bySubject[subjectCode];
            } else {
                state.lessonMeetingCache.bySubject = {};
            }
        },
        setLessonMeetingDetailCache(state, action) {
            const { key, meeting, entries, available_labels } = action.payload;
            state.lessonMeetingCache.meetingDetail[key] = {
                meeting,
                entries,
                available_labels: available_labels || [],
            };
        },
        setBkFollowUpPageCache(state, action) {
            const { cacheKey, items, meta, summary, studentOptions } = action.payload;
            state.bkFollowUpCache.pages[cacheKey] = { items, meta };
            if (summary) state.bkFollowUpCache.summary = summary;
            if (studentOptions) state.bkFollowUpCache.studentOptions = studentOptions;
        },
        setBkFollowUpDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.bkFollowUpCache.details[id] = detail;
        },
        invalidateBkFollowUpCache(state, action) {
            state.bkFollowUpCache.pages = {};
            if (action.payload?.summary) state.bkFollowUpCache.summary = action.payload.summary;
        },
        setDashboardLiveCache(state, action) {
            state.dashboardLiveCache = {
                loaded: true,
                metrics: action.payload.metrics || null,
                recentActivities: action.payload.recentActivities || [],
                recentStudents: action.payload.recentStudents || [],
            };
        },
    },
});

export const {
    updateScheduleRule,
    addAutoRule,
    toggleAutoRuleStatus,
    recordRfidTap,
    addManualMonitoringRecord,
    correctStudentDailyLog,
    correctTeacherDailyLog,
    addManualGateTap,
    sendBatchNotifications,
    updateTriggerSettings,
    recordBkFollowUp,
    setRulePageCache,
    invalidateRuleCache,
    setAutoRulePageCache,
    setAutoRuleDetailCache,
    invalidateAutoRuleCache,
    setDailyAttendancePageCache,
    setDailyAttendanceDetailCache,
    invalidateDailyAttendanceCache,
    setGateEventPageCache,
    invalidateGateEventCache,
    setNotificationPageCache,
    setNotificationDetailCache,
    invalidateNotificationCache,
    setLessonSchedulePageCache,
    setLessonMeetingListCache,
    invalidateLessonMeetingCache,
    setLessonMeetingDetailCache,
    setBkFollowUpPageCache,
    setBkFollowUpDetailCache,
    invalidateBkFollowUpCache,
    setDashboardLiveCache,
} = attendanceSlice.actions;
export default attendanceSlice.reducer;
