# BLUEPRINT SISTEM INFORMASI TERINTEGRASI LEMBAGA PENDIDIKAN (DATA CENTER + AKADEMIK TERPADU)

## Arsitektur 2 Database, SSO, RBAC, Unit Pendidikan (SMK, SMP, MA, MTs), Absensi RFID, Akademik, Kesiswaan, Keamanan React, dan Rancangan DBML / draw.io

**Versi dokumen:** 3.0  
**Tanggal:** 2 Desember 2026  
**Status:** Blueprint Final — Arsitektur **2 Project (**`**datacenter_db**` **+** `**akademik_db**`**)**, Penghapusan entitas Kampus diganti **Unit Pendidikan (**`**SMK**`**,** `**SMP**`**, dll.)**, Pure React Redux State, Standar Keamanan (`SECURITY.md`), serta Artefak DBML (`docs/database.dbdiagram.dbml`) & draw.io (`docs/database-erd-smk-pro.drawio`)

---

## 1\. Ringkasan Eksekutif

Dokumen ini merupakan blueprint sistem informasi terintegrasi untuk yayasan atau lembaga pendidikan yang menaungi lebih dari satu unit/jenjang sekolah seperti **SMK**, **SMP**, **MA**, maupun **MTs** (termasuk pembagian rombel/unit Putra dan Putri bila diperlukan). Sistem dirancang sebagai **dua project utama dengan dua database terpisah** agar batas tanggung jawab jelas dan integrasi operasional berjalan efisien:

1.  **Data Center (**`**datacenter_db**`**)** — pusat identitas global (`users.uuid`), data induk civitas (`students`, `student_guardians`, `teachers`, `staff`), **master unit pendidikan (**`**educational_units**`**: menyimpan data** `**"SMK"**`**,** `**"SMP"**`**,** `**"MA"**`**,** `**"MTs"**`**, dll.)**, jabatan (`positions`), penugasan unit (`user_assignments`), SSO/OAuth 2.0 (`applications`, `user_sessions`), serta RBAC (`roles`, `permissions`, `role_permissions`, `user_role_assignments`).
2.  **Akademik Terpadu (**`**akademik_db**`**)** — menggabungkan **Akademik & Kurikulum**, **Absensi & Gerbang RFID**, serta **Kesiswaan & Disiplin** ke dalam satu database terpadu. Dengan penggabungan ini, jadwal pelajaran, penempatan siswa rombel, pertemuan KBM (`P1–P16`), event tap RFID, rekap harian, perizinan, dan catatan poin prestasi/pelanggaran saling terhubung melalui **Foreign Key SQL lokal**, sementara referensi civitas dan unit pendidikan merujuk ke `datacenter_db` melalui UUID.

Kedua aplikasi tetap terpisah secara kredensial dan deployment, berkomunikasi melalui API, SSO/OIDC, UUID, dan sinkronisasi proyeksi civitas (`people`). Tidak ada Foreign Key SQL lintas database.

Sistem akses mendukung satu akun dengan banyak role sesuai unit pendidikan (`SMK`, `SMP`), kelas, atau penugasan. Sistem perizinan mendukung sakit, izin, tugas luar, dan dispensasi tanpa membuat event tap RFID palsu.

---

## 2\. Tujuan dan Prinsip Desain

### 2.1 Tujuan

*   Mencatat kehadiran siswa dan guru melalui RFID di gerbang.
*   Mendukung beberapa lokasi sekolah, termasuk Putra dan Putri.
*   Mengelola identitas dan data induk secara terpusat.
*   Mengelola jadwal pelajaran, mata pelajaran, kelas, guru, dan jurnal mengajar.
*   Menghasilkan rekomendasi absensi per sesi pelajaran berdasarkan data gerbang dan jadwal.
*   Memungkinkan guru memeriksa dan mengonfirmasi absensi siswa.
*   Mengelola izin dan penugasan resmi agar evaluasi absensi otomatis mempertimbangkan kegiatan yang telah disetujui.
*   Menyediakan SSO dan kontrol akses berbasis role-permission.
*   Mendukung satu akun dengan beberapa role sekaligus.
*   Memisahkan database berdasarkan domain agar mudah dipelihara dan dikembangkan.

### 2.2 Prinsip utama

1.  **Satu project memiliki satu tanggung jawab utama.**
2.  **Satu database untuk setiap project.**
3.  **Data induk memiliki satu sumber kebenaran (source of truth).**
4.  **Integrasi antarproject menggunakan API dan UUID.**
5.  **Role dan permission dapat dikelola secara fleksibel, tetapi tetap dibatasi oleh scope.**
6.  **Event RFID mentah tidak dihapus atau diubah untuk memperbaiki rekap.**
7.  **Tidak ada tap RFID bukan berarti langsung ABSENT.** Gunakan status menunggu evaluasi sampai batas waktu yang ditentukan.
8.  **Izin resmi bukan event RFID.** Izin menjadi dasar pengecualian/perhitungan status.
9.  **Kehadiran di gerbang tidak otomatis membuktikan kehadiran di kelas.** Guru tetap melakukan verifikasi absensi per sesi.
10.  **Semua perubahan penting dapat diaudit.**

---

## 3\. Ruang Lingkup Sistem

### 3.1 Cakupan tahap pertama (MVP)

*   Data Center dan identitas pengguna (`datacenter_db`).
*   Data siswa, wali siswa, guru, staf, unit pendidikan (`SMK`, `SMP`, `MA`, `MTs`), dan penugasan.
*   SSO antara Data Center dan Akademik Terpadu.
*   Role dan permission berbasis unit pendidikan (`EDUCATIONAL_UNIT`) & kelas (`CLASS`).
*   Sinkronisasi proyeksi civitas (`people`) ke Akademik Terpadu (`akademik_db`).
*   Perangkat RFID per unit pendidikan.
*   Pencatatan tap masuk/keluar.
*   Rekap absensi harian siswa.
*   Rekap kehadiran guru berdasarkan penugasan/lokasi.
*   Manajemen izin dan penugasan resmi terjadwal.
*   Manajemen kelas, siswa per kelas, mata pelajaran, jadwal, sesi pelajaran.
*   Jurnal mengajar dan absensi per sesi.
*   Laporan dasar dan audit log.

### 3.2 Pengembangan lanjutan

*   Notifikasi WhatsApp/email.
*   Dashboard wali kelas, BK, kepala sekolah, dan orang tua.
*   Integrasi perangkat tambahan.
*   Analitik tren keterlambatan dan ketidakhadiran.
*   Pengelolaan kegiatan ekstrakurikuler.
*   Integrasi sistem keuangan atau pembayaran bila dibutuhkan.
*   Mobile app untuk guru/siswa/orang tua.
*   Sinkronisasi offline-first untuk perangkat gerbang jika koneksi internet tidak stabil.

---

## 4\. Arsitektur 2 Project dan 2 Database Terpisah

```
┌──────────────────────────────────────────────────────────┐
│                      DATA CENTER                         │
│                     datacenter_db                        │
│                                                          │
│  Identity (users, person_profiles), SSO (applications)   │
│  Civitas (students, student_guardians, teachers, staff)  │
│  Educational Units ("SMK", "SMP", "MA"), Positions       │
│  Assignments (user_assignments), RBAC (roles/perms)      │
└────────────────────────────┬─────────────────────────────┘
                             │
                API / OAuth2 SSO / UUID Sync
                             │
┌────────────────────────────▼─────────────────────────────┐
│                   AKADEMIK TERPADU                       │
│         (Akademik + Absensi RFID + Kesiswaan)            │
│                      akademik_db                         │
│                                                          │
│  [Akademik]   academic_years, semesters, majors,         │
│               classes, class_students, subjects,         │
│               academic_schedules, calendar_events,       │
│               class_promotions, graduation_batches       │
│  [Absensi]    people, attendance_cards, devices, events, │
│               student_daily_attendances, lesson_meetings │
│               permissions, rules, automatic_rules, logs  │
│  [Kesiswaan]  achievement_categories, violation_cats,    │
│               student_point_records                      │
└──────────────────────────────────────────────────────────┘
```

### 4.1 Project 1 — Data Center (`datacenter_db`)

**Tanggung jawab:** sumber kebenaran tunggal (_Single Source of Truth_) bagi identitas civitas, unit pendidikan, SSO, dan hak akses dasar.

Data yang dimiliki:

*   Akun pengguna (`users`) dan profil pribadi (`person_profiles`).
*   Data induk siswa (`students`), orang tua/wali (`student_guardians`), guru (`teachers`), dan staf (`staff`).
*   Unit pendidikan/jenjang sekolah (`educational_units` — menyimpan data konkret seperti **SMK**, **SMP**, **MA**, **MTs**). **Entitas "Kampus" ditiadakan** karena lembaga adalah sekolah menengah berbasis unit pendidikan, bukan perguruan tinggi.
*   Jabatan/posisi (`positions`) dan penugasan pada unit pendidikan (`user_assignments`).
*   Registrasi aplikasi SSO (`applications`, `user_sessions`) serta matriks RBAC (`roles`, `permissions`, `role_permissions`, `user_role_assignments`).

### 4.2 Project 2 — Akademik Terpadu (`akademik_db`: Akademik + Absensi + Kesiswaan)

**Tanggung jawab:** menggabungkan seluruh operasional pembelajaran, kurikulum, kehadiran gerbang RFID, absensi tatap muka mapel, perizinan, serta manajemen poin prestasi & pelanggaran siswa dalam satu database kohesif.

Data yang dimiliki:

*   **Proyeksi Civitas Lokal (**`**people**`**)**: salinan ringan identitas dari `datacenter_db` via `central_user_uuid` + `educational_unit_uuid` untuk lookup cepat.
*   **Akademik & Kurikulum**: `academic_years`, `semesters`, `majors`, `classes`, `class_students`, `subjects`, `teacher_subject_assignments`, `academic_schedules`, `academic_calendar_events`, `class_promotions`, `graduation_batches`. _(Catatan: bebas LMS/penyimpanan file tugas belajar siswa)._
*   **Absensi & Gerbang RFID**: `attendance_cards`, `attendance_devices`, `attendance_events`, `student_daily_attendances`, `teacher_assignment_attendances`, `lesson_meetings` & `lesson_meeting_attendances` (_matriks 16 pertemuan & tarik status gerbang 1-klik_), `attendance_permissions`, `permission_targets`, `attendance_rules`, `automatic_attendance_rules`, `notification_logs`, `attendance_audit_logs`.
*   **Kesiswaan & Disiplin**: `achievement_categories`, `violation_categories`, `student_point_records`.

### 4.3 Arsitektur Frontend & State Management Saat Ini (Hybrid React + Pure Redux State)

Pada implementasi prototipe antarmuka (`smk-pro`), seluruh antarmuka dibangun sebagai hybrid monolith Laravel 13 + Inertia.js + React 19 dengan prinsip:

1.  **Pure React State Management (**`**resources/js/store/slices/***`**)**: Seluruh dataset operasional dikelola murni pada React Redux Toolkit (`civitasSlice`, `academicSlice`, `attendanceSlice`, `kesiswaanSlice`, `settingsSlice`, `authSlice`, `uiSlice`), tanpa menanamkan data mock di dalam PHP Controller (`routes/web.php` memetakan rute langsung ke komponen Inertia via `Route::inertia`).
2.  **Komponen UI Terstandar (**`**resources/js/components/ui/***`**)**: `@tanstack/react-table` (`DataTable`), `@tanstack/charts`, Chrome-style `<Tabs>` di dalam card, `react-toastify` (_white card + colored border_), dan `lucide-react`.
3.  **Standar Keamanan Frontend (**`**SECURITY.md**` **&** `**resources/js/utils/security.js**`**)**: `useActionLock()` anti-race condition / double-submit, `sanitizeCsvCell()` anti CSV Formula Injection (CWE-1236), `validateImageFile()` anti SVG XSS pada unggah foto, serta `sanitizeText`, `sanitizeCode`, dan `clampNumber`.

### 4.4 Deployment Database Terpisah

Pada tahap produksi, kedua database (`datacenter_db` dan `akademik_db`) dapat dijalankan pada server PostgreSQL yang sama sebagai dua database terpisah dengan kredensial dan izin akses tersendiri.

---

## 5\. Identitas, SSO, dan Sinkronisasi

### 5.1 Identitas tunggal

Setiap orang memiliki satu identitas global di Data Center, misalnya `user_uuid`.

Contoh:

*   Guru A memiliki satu akun.
*   Guru A bertugas sebagai guru mata pelajaran.
*   Guru A juga menjadi Guru BK.
*   Guru A juga menjadi Wali Kelas.
*   Guru A memiliki penugasan mengajar lintas unit lokasi SMK, yaitu pada **Unit SMK Putra** dan **Unit SMK Putri**.

Akun tetap satu. Penugasan dan role dapat lebih dari satu.

### 5.2 Alur SSO

1.  Pengguna membuka aplikasi **Akademik Terpadu** (`akademik_db`).
2.  Aplikasi mengarahkan pengguna ke **Data Center** (`datacenter_db`) untuk login jika belum memiliki sesi SSO aktif.
3.  Data Center memverifikasi kredensial.
4.  Data Center mengembalikan authorization code/token sesuai mekanisme OAuth 2.0 / OIDC yang dipilih.
5.  Aplikasi Akademik Terpadu memvalidasi token dan mengambil identitas pengguna (`central_user_uuid`).
6.  Aplikasi memuat role dan permission sesuai scope unit pendidikan (`SMK`, `SMP`, dll.) atau kelas yang ditugaskan.
7.  Pengguna masuk tanpa login ulang selama sesi/token masih valid.

**Rekomendasi:** gunakan standar OAuth 2.0 / OpenID Connect jika memungkinkan, dengan Authorization Code Flow + PKCE untuk aplikasi berbasis browser. Jangan membuat sistem token sendiri tanpa kebutuhan dan desain keamanan yang jelas.

### 5.3 Token dan keamanan

*   Gunakan HTTPS.
*   Simpan password menggunakan algoritma hash yang sesuai, bukan enkripsi reversible.
*   Access token berumur pendek.
*   Refresh token dikelola dengan aman dan dapat dicabut.
*   Validasi issuer, audience, signature, expiry, dan scope token.
*   Jangan mengirim password pengguna antar aplikasi.
*   Simpan secret aplikasi dalam environment/secret manager, bukan repository.
*   Catat login, logout, kegagalan login, dan pencabutan sesi.
*   Gunakan MFA untuk akun dengan hak administratif tinggi bila memungkinkan.

### 5.4 Sinkronisasi data

Data Center menjadi sumber kebenaran identitas (`source of truth`). **Akademik Terpadu** menyimpan proyeksi lokal pada tabel `people` (`central_user_uuid` + `educational_unit_uuid`) agar query jadwal, absensi RFID, dan kesiswaan berjalan cepat dengan Foreign Key SQL lokal tanpa panggilan sinkron berulang ke Data Center.

Contoh:

*   Data Center mengirim event `student.updated` atau `teacher.assigned`.
*   Akademik Terpadu memperbarui baris proyeksi pada tabel `people`.

Gunakan:

*   UUID stabil (`central_user_uuid`, `educational_unit_uuid`).
*   Webhook atau message queue.
*   Retry dan dead-letter handling.
*   Idempotency key agar event yang dikirim ulang tidak membuat duplikasi.
*   `synced_at` dan status sinkronisasi.
*   Rekonsiliasi berkala untuk mendeteksi data yang tertinggal.

---

## 6\. Desain Role dan Permission Multi-Role

### 6.1 Kebutuhan

Satu akun dapat memiliki banyak role dan setiap role mempunyai banyak permission. Satu permission juga dapat digunakan oleh banyak role.

Contoh satu akun:

| Akun | Role | Contoh permission |
| --- | --- | --- |
| Guru A | Guru Mata Pelajaran | Melihat jadwal sendiri, mengisi jurnal pertemuan `P1–P16`, mengonfirmasi absensi kelas yang diajar |
| Guru A | Guru BK / Kesiswaan | Melihat data pelanggaran/prestasi sesuai kewenangan, mengelola tindak lanjut BK |
| Guru A | Wali Kelas | Melihat rekap siswa di kelas wali, memantau izin dan keterlambatan |
| Guru A | Operator Perangkat & Presensi | Mengelola perangkat RFID gerbang pada unit pendidikan yang ditugaskan |

### 6.2 Relasi many-to-many

```
users
  │
  └──< user_role_assignments >── roles
                                      │
                                      └──< role_permissions >── permissions
```

Relasi:

*   `users` M:N `roles` melalui `user_role_assignments`.
*   `roles` M:N `permissions` melalui `role_permissions`.
*   Role dapat dibatasi oleh aplikasi, unit pendidikan (`SMK`, `SMP`), kelas, dan masa berlaku.

### 6.3 Scope akses

Role tidak cukup hanya bernama `guru` atau `admin`. Sistem harus mengetahui **di mana dan pada data apa** role itu berlaku.

Contoh:

*   Wali Kelas X TKJ 1 (SMK) hanya dapat mengakses siswa kelas X TKJ 1.
*   Guru mata pelajaran hanya dapat mengisi jurnal pada sesi yang menjadi tanggung jawabnya.
*   Kepala Unit **SMK** hanya melihat data rombel dan presensi pada unit SMK dalam kewenangannya (bukan unit **SMP**).
*   Operator Gerbang RFID unit **SMP Putra** hanya mengelola perangkat reader di unit tersebut.

Scope yang disarankan:

*   `GLOBAL`
*   `EDUCATIONAL_UNIT` _(misalnya membatasi akses per unit_ `_SMK_`_,_ `_SMP_`_,_ `_MA_`_,_ `_MTs_`_)_
*   `CLASS`
*   `OWN`
*   `ASSIGNMENT`

### 6.4 Struktur permission

Gunakan pola kode yang konsisten, misalnya:

*   `students.view`
*   `students.create`
*   `students.update`
*   `attendance.events.view`
*   `attendance.daily.verify`
*   `attendance.permissions.approve`
*   `attendance.devices.manage`
*   `academic.schedules.manage`
*   `academic.lesson_meetings.pull_gate`
*   `academic.lesson_meetings.finalize`
*   `kesiswaan.records.manage`
*   `users.manage`
*   `roles.manage`
*   `permissions.manage`

Jangan hanya menyembunyikan tombol di frontend. Setiap endpoint backend wajib memeriksa permission dan scope.

### 6.5 Rekomendasi penempatan role

*   Identitas akun, daftar aplikasi SSO, penugasan unit pendidikan, dan matriks dasar RBAC (`roles`, `permissions`, `role_permissions`, `user_role_assignments`) tersentralisasi di **Data Center** (`datacenter_db`).
*   Penegakan guard otorisasi (_middleware / Laravel Policy_) dijalankan di masing-masing aplikasi sesuai konteks `scope_type` (`GLOBAL`, `EDUCATIONAL_UNIT`, `CLASS`, `OWN`, `ASSIGNMENT`).

---

## 7\. Manajemen Perizinan dan Penugasan Resmi

### 7.1 Tujuan

Modul perizinan harus lebih dari sekadar mencatat siswa sakit atau tidak masuk. Modul ini perlu dapat memengaruhi evaluasi absensi secara otomatis berdasarkan tanggal, jam, lokasi, dan status persetujuan.

Contoh:

*   Siswa mengikuti piket/kegiatan resmi di luar sekolah.
*   Siswa mengikuti lomba mewakili sekolah.
*   Siswa menjalankan tugas dari sekolah.
*   Siswa sakit atau izin.
*   Siswa memiliki dispensasi pada jam tertentu.
*   Guru menjalankan tugas dinas atau penugasan di lokasi lain.

### 7.2 Jenis izin/pengecualian

| Jenis | Contoh | Dampak pada evaluasi absensi |
| --- | --- | --- |
| SAKIT | Sakit satu hari | Tidak dianggap alpa pada rentang yang disetujui |
| IZIN | Izin keluarga | Mengikuti kebijakan sekolah |
| DISPENSASI | Diizinkan meninggalkan kelas pada jam tertentu | Mengecualikan periode yang disetujui |
| TUGAS\_LUAR | Piket/kegiatan resmi di luar sekolah | Tidak dianggap terlambat/tidak hadir pada periode penugasan |
| LOMBA/KEGIATAN | Mewakili sekolah | Tidak dianggap alpa pada periode kegiatan |
| DINAS | Penugasan resmi guru/staf | Menjadi dasar pengecualian kehadiran penugasan |
| CUTI | Cuti guru/staf | Mengikuti aturan kepegawaian |
| PEMBEBASAN\_TUGAS | Tidak diwajibkan hadir pada penugasan tertentu | Mengecualikan evaluasi penugasan terkait |

Jenis-jenis tersebut perlu dikonfigurasi agar kebijakan lembaga tidak tertanam permanen dalam kode aplikasi.

### 7.3 Contoh otomatisasi piket luar sekolah

Misalnya:

*   Siswa: Ahmad.
*   Kegiatan: Piket inventaris di unit lain/luar sekolah.
*   Tanggal: 3–4 Desember 2026.
*   Waktu: 06.30–10.00.
*   Lokasi: di luar gerbang sekolah.
*   Status: disetujui Wakil Kepala Sekolah.

Alur:

1.  Petugas membuat pengajuan/penugasan untuk Ahmad.
2.  Memilih tanggal dan waktu mulai/selesai.
3.  Memilih jenis `TUGAS_LUAR`.
4.  Menambahkan lokasi, alasan, dan bukti bila diperlukan.
5.  Pejabat berwenang menyetujui.
6.  Sistem menyimpan periode pengecualian yang telah disetujui.
7.  Pada tanggal tersebut, mesin evaluasi absensi memeriksa pengecualian sebelum menentukan keterlambatan/ketidakhadiran.
8.  Jika Ahmad tidak melakukan tap karena menjalankan tugas resmi, sistem tidak menandainya terlambat/absen pada periode yang dikecualikan.
9.  Sistem tetap menampilkan status seperti `OFFICIAL_DUTY` atau `EXCUSED`, bukan membuat event RFID palsu.

Jika tugas hanya berlangsung sampai pukul 10.00, aturan kehadiran dapat kembali berlaku setelah periode tersebut, sesuai kebijakan sekolah. Apabila jadwal pelajaran dimulai saat siswa masih bertugas, guru dapat melihat informasi tugas resmi pada preview absensi.

### 7.4 Aturan penting perizinan

*   Hanya izin `APPROVED` yang memengaruhi perhitungan otomatis.
*   Izin `PENDING` tidak boleh otomatis menghapus keterlambatan/ketidakhadiran.
*   Izin harus memiliki rentang tanggal dan waktu.
*   Izin dapat berlaku untuk seluruh hari, jam tertentu, lokasi tertentu, atau sesi tertentu.
*   Harus ada pembuat, pemberi persetujuan, waktu persetujuan, alasan, dan bukti bila diperlukan.
*   Perubahan atau pembatalan izin setelah absensi difinalisasi harus menghasilkan proses revisi/audit.
*   Cegah izin ganda yang bertentangan atau tandai untuk ditinjau.
*   Kebijakan siapa yang boleh menyetujui harus dikontrol oleh permission dan scope.

### 7.5 Status izin dan status absensi adalah hal berbeda

Status izin:

*   `DRAFT`
*   `SUBMITTED`
*   `APPROVED`
*   `REJECTED`
*   `CANCELLED`

Status absensi:

*   `PRESENT`
*   `LATE`
*   `ABSENT`
*   `SICK`
*   `LEAVE`
*   `OFFICIAL_DUTY`
*   `EXCUSED`
*   `UNCONFIRMED`

Jangan mencampur status persetujuan izin dengan status kehadiran.

---

## 8\. Modul Absensi Gerbang RFID (`akademik_db`)

### 8.1 Proses tap RFID

1.  Perangkat membaca UID kartu.
2.  Perangkat mengirim UID dan kredensial perangkat ke endpoint tap **Akademik Terpadu** (`POST /api/v1/device/attendance-events`).
3.  Backend memvalidasi token perangkat (`device_token_hash`).
4.  Backend menentukan unit pendidikan (`educational_unit_uuid`, mis. **SMK** atau **SMP**) berdasarkan perangkat terdaftar di server, bukan payload bebas client.
5.  Backend mencari kartu aktif (`attendance_cards`) dan proyeksi civitas (`people`).
6.  Backend memeriksa duplikasi tap/idempotency (`event_uuid`) dan aturan debounce.
7.  Backend menyimpan event mentah (`attendance_events`).
8.  Backend memperbarui rekap harian siswa (`student_daily_attendances`) secara transaksional.
9.  Backend mengembalikan hasil ke perangkat dan memicu notifikasi WA wali bila diperlukan.

### 8.2 Masuk dan keluar

Setiap perangkat terdaftar pada unit pendidikan dan gerbang tertentu. Event menyimpan:

*   Orang yang melakukan tap (`person_id`).
*   Kartu yang digunakan (`card_id`).
*   Perangkat pembaca (`device_id`).
*   Unit pendidikan (diturunkan dari perangkat).
*   Jenis event masuk/keluar (`CHECK_IN` / `CHECK_OUT`).
*   Waktu kejadian (`event_time`).
*   Sumber event (`RFID` / `MANUAL`).

Jika perangkat hanya dapat membaca UID dan belum dapat menentukan masuk/keluar, tentukan mekanisme yang eksplisit: perangkat masuk dan keluar terpisah, tombol mode, atau konfigurasi reader (`GATE_IN`, `GATE_OUT`, `MULTI_DIRECTION`). Jangan menebak arah hanya dari tap berulang tanpa aturan yang jelas.

### 8.3 Multi-unit & Putra/Putri untuk guru

Kehadiran guru dievaluasi per penugasan/unit pendidikan (`user_assignments`), bukan otomatis disebarkan dari satu unit ke unit lain.

Contoh:

*   Guru B memiliki penugasan di **Unit SMK Putra** dan **Unit SMK Putri**.
*   Tap di gerbang **Unit SMK Putra** menjadi bukti kehadiran di lokasi tersebut.
*   Tap tersebut tidak otomatis membuktikan kehadiran di **Unit SMK Putri**.
*   Jika guru menjalankan tugas resmi di SMK Putra dan dibebaskan dari kewajiban tap di SMK Putri, harus ada penugasan/pengecualian yang disetujui untuk penugasan terkait.
*   Jika belum ada tap dan belum melewati batas evaluasi, status tetap `PENDING`, bukan langsung `ABSENT`.

Jika kedua unit mewajibkan kehadiran fisik, bukti kehadiran dicatat pada masing-masing `teacher_assignment_attendances`.

### 8.4 Rekap harian siswa

Rekap harian dibentuk dari event mentah dan aturan sekolah:

*   Tap pertama masuk (`first_check_in_event_id`).
*   Tap keluar terakhir (`last_check_out_event_id`).
*   Unit pendidikan (`SMK`, `SMP`, dll.).
*   Kalender akademik (`academic_calendar_events`).
*   Aturan keterlambatan (`attendance_rules`).
*   Izin/penugasan yang disetujui (`attendance_permissions`).

Rekap harian tidak menggantikan event mentah. Event mentah tetap disimpan untuk audit dan perhitungan ulang.

---

## 9\. Modul Akademik, Kurikulum & Kesiswaan Terpadu (`akademik_db`)

### 9.1 Ruang Lingkup Manajemen Akademik & Kesiswaan

Karena **Akademik, Absensi RFID, dan Kesiswaan** terpadu dalam satu database (`akademik_db`), seluruh data rombel, jadwal, pertemuan mapel, izin, serta pembinaan karakter siswa saling terhubung dengan **Foreign Key SQL lokal**. Sistem ini tetap **tidak memuat modul pembelajaran/materi ajar (LMS)**.

Fitur inti terpadu di `akademik_db`:

*   **Manajemen Tahun Ajaran & Semester**: Aktivasi periode akademik aktif (`GANJIL`/`GENAP`) secara atomik agar seluruh kalender, rombel, dan penjadwalan merujuk satu periode aktif.
*   **Manajemen Jurusan & Kompetensi Keahlian (**`**majors**`**)**: Pengelolaan program keahlian unit SMK (`RPL`, `TKJ`, `DKV`, `TB`, `AKL`), penetapan Ketua Program (Kaprog), akreditasi, dan daya tampung SPMB.
*   **Kelas & Rombel (**`**classes**`**)**: Rombongan belajar per unit pendidikan (`SMK`, `SMP`, `MA`, `MTs`), tingkat, dan pembagian Putra/Putri, lengkap dengan wali kelas dan kapasitas siswa.
*   **Penempatan Siswa (**`**class_students**`**)**: Mapping siswa aktif ke rombel per tahun ajaran.
*   **Struktur Mata Pelajaran (**`**subjects**`**)**: Kelompok kurikulum (`Kejuruan Produktif`, `Muatan Nasional`, `Kejuruan`, `Mulok`) beserta beban jam per minggu (`JP`).
*   **Penugasan Guru Pengampu (**`**teacher_subject_assignments**`**)**: Penetapan guru yang mengampu mata pelajaran pada kelas dan tahun ajaran tertentu (mendukung penugasan lintas unit `SMK`/`SMP`).
*   **Jadwal Pelajaran Mingguan (**`**academic_schedules**`**)**: Matriks jadwal KBM (`Matriks Penuh`, `Fokus 1 Hari`, `Tabel Rinci`) dengan deteksi bentrok guru dan ruangan.
*   **Kalender Akademik (**`**academic_calendar_events**`**)**: Tampilan kalender bulanan interaktif dan tabel agenda (`PKL`, `EXAM`, `HOLIDAY`, `EVENT`) dengan sasaran spesifik per jurusan, tingkat, rombel, atau unit pendidikan.
*   **Kenaikan Kelas & Kelulusan (**`**class_promotions**`**,** `**graduation_batches**`**)**: Alur promosi kelas massal (`X → XI → XII` atau `VII → VIII → IX`) dan penetapan kelulusan tingkat akhir ke status Alumni.
*   **Kesiswaan & Disiplin Terpisah**: Pencatatan kategori dan transaksi **Manajemen Prestasi** (`ACHIEVEMENT`) serta **Manajemen Pelanggaran & Takzir** (`VIOLATION`) pada tabel `achievement_categories`, `violation_categories`, dan `student_point_records`.

### 9.2 Pemisahan Domain dari LMS & Integrasi Presensi Gerbang

1.  **Bebas Modul Pembelajaran (LMS)**:  
    Pengelolaan berkas materi/tugas video dihindari agar database akademik tetap ringan dan fokus pada administrasi KBM resmi.
2.  **Integrasi Cerdas ke Presensi & Jurnal Mapel (**`**P1–P16**`**)**:  
    Data tap gerbang harian (`attendance_events` & `student_daily_attendances`) berada satu database dengan `lesson_meetings` & `lesson_meeting_attendances`, sehingga pada modul **Presensi Harian & Mapel**, guru melakukan alur 3 langkah (_Pilih Mapel → Matriks 16 Pertemuan → Validasi Pertemuan dengan 1-klik Tarik Data Tap Gerbang & Izin_) secara langsung tanpa sinkronisasi API eksternal antar database.

---

## 10\. Rancangan Database

### Konvensi database

*   Contoh skema menggunakan PostgreSQL.
*   Nama tabel menggunakan `snake_case`.
*   Primary key lokal dapat menggunakan `BIGINT` identity.
*   UUID digunakan sebagai identifier lintas project.
*   Semua tabel operasional sebaiknya memiliki `created_at` dan `updated_at` jika relevan.
*   Gunakan `deleted_at` hanya untuk data yang memang membutuhkan soft delete. Jangan soft-delete event audit/kehadiran mentah.
*   Timestamp disimpan konsisten dalam UTC; aplikasi menampilkan waktu `Asia/Jakarta`.
*   Tambahkan foreign key lokal, unique constraint, check constraint, dan index sesuai kebutuhan.
*   Kolom `status` sebaiknya memakai enum database atau tabel referensi/check constraint sesuai kebutuhan evolusi sistem.

---

# BAGIAN A — DATABASE DATA CENTER

Database: `datacenter_db`

## A1. `users`

Akun global setiap orang.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| uuid | UUID UNIQUE | Identitas global lintas aplikasi |
| username | VARCHAR(80) UNIQUE | Nama login |
| email | VARCHAR(190) UNIQUE NULL | Email login / SSO |
| password\_hash | VARCHAR(255) NULL | Hash password (Argon2id / Bcrypt) |
| phone | VARCHAR(30) NULL | Nomor telepon |
| status | VARCHAR(20) | ACTIVE, INACTIVE, SUSPENDED |
| email\_verified\_at | TIMESTAMP NULL | Waktu verifikasi email |
| last\_login\_at | TIMESTAMP NULL | Login terakhir |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A2. `person_profiles`

Profil umum orang yang terkait dengan akun (1:1 dengan `users`).

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id UNIQUE | Akun pemilik profil |
| full\_name | VARCHAR(160) | Nama lengkap |
| gender | VARCHAR(10) NULL | `L` atau `P` |
| birth\_place | VARCHAR(100) NULL | Tempat lahir |
| birth\_date | DATE NULL | Tanggal lahir |
| religion | VARCHAR(30) | Islam, Kristen, Katolik, Hindu, Buddha, Konghucu |
| address | TEXT NULL | Alamat lengkap |
| photo\_path | VARCHAR(255) NULL | Lokasi file foto profil (JPG/PNG/WEBP tervalidasi) |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A3. `students`

Data induk siswa yang terdaftar pada unit pendidikan tertentu (**SMK**, **SMP**, **MA**, **MTs**, dll.).

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id UNIQUE | Akun/identitas siswa (SSO portal) |
| educational\_unit\_id | BIGINT FK educational\_units.id | Unit pendidikan asal (mis. unit `SMK` atau `SMP`) |
| student\_number | VARCHAR(50) UNIQUE | NIS internal sekolah |
| national\_student\_number | VARCHAR(50) UNIQUE NULL | NISN nasional |
| entry\_year | VARCHAR(20) | Tahun masuk (contoh: `2024/2025`) |
| admission\_date | DATE NULL | Tanggal masuk |
| graduation\_date | DATE NULL | Tanggal lulus |
| student\_status | VARCHAR(20) | ACTIVE, GRADUATED, TRANSFERRED, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A4. `student_guardians`

Data orang tua / wali murid untuk profil 360° siswa dan notifikasi WhatsApp otomatis.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| student\_id | BIGINT FK students.id | Siswa terkait |
| guardian\_name | VARCHAR(160) | Nama orang tua / wali |
| relation | VARCHAR(50) | Ayah Kandung, Ibu Kandung, Wali |
| occupation | VARCHAR(100) NULL | Pekerjaan wali |
| whatsapp\_number | VARCHAR(30) | Nomor WA penerima notifikasi gerbang |
| is\_primary | BOOLEAN | Wali utama |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A5. `teachers`

Data induk guru dan asatidz.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id UNIQUE | Akun guru |
| homebase\_unit\_id | BIGINT FK educational\_units.id | Unit pendidikan homebase (mis. `SMK` atau `SMP`) |
| niy | VARCHAR(50) UNIQUE | Nomor Induk Yayasan |
| employee\_number | VARCHAR(50) UNIQUE NULL | NIP / NUPTK |
| teacher\_category | VARCHAR(60) | Produktif, Normatif/Adaptif, Asatidz, Konselor BK |
| education | VARCHAR(120) NULL | Pendidikan terakhir |
| employment\_status | VARCHAR(30) | GTY, GTT, ASN |
| cross\_unit\_allowed | BOOLEAN | Izin mengajar lintas unit/jenjang (mis. mengajar di `SMK` & `SMP`) |
| join\_year | VARCHAR(10) NULL | Tahun bergabung |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A6. `staff`

Data tenaga kependidikan/non-guru.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id UNIQUE | Akun staf |
| educational\_unit\_id | BIGINT FK educational\_units.id NULL | Unit tugas staf (NULL jika level yayasan pusat) |
| employee\_number | VARCHAR(50) UNIQUE NULL | Nomor pegawai |
| unit\_work | VARCHAR(100) | Tata Usaha, IT Data Center, Keamanan Gerbang, Piket |
| staff\_status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A7. `educational_units` (Unit Pendidikan / Jenjang Lembaga)

Menggantikan konsep `campuses` (yang tidak relevan untuk sekolah menengah). Tabel ini menyimpan daftar seluruh jenjang / unit sekolah di bawah naungan lembaga, seperti `**SMK**`, `**SMP**`, `**MA**`, `**MTs**`, dan `**SD**`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| uuid | UUID UNIQUE | Referensi lintas project (`educational_unit_uuid` di `akademik_db`) |
| code | VARCHAR(30) UNIQUE | Kode unik unit (contoh: `UNIT-SMK`, `UNIT-SMP`, `UNIT-MA`) |
| name | VARCHAR(150) | Nama resmi sekolah/unit |
| level | VARCHAR(30) | Jenjang pendidikan: `**SMK**`, `**SMP**`, `**MA**`, `**MTs**`, `**SD**` |
| npsn | VARCHAR(30) NULL | Nomor Pokok Sekolah Nasional |
| gender\_division | VARCHAR(20) | Pembagian lingkungan belajar: `PUTRA`, `PUTRI`, atau `CAMPURAN` |
| address | TEXT NULL | Alamat unit sekolah |
| timezone | VARCHAR(60) | Zona waktu (contoh: `Asia/Jakarta`) |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

**Contoh Data Tersimpan di Tabel** `**educational_units**`**:**

| id | code | name | level | npsn | gender\_division | status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `UNIT-SMK-PA` | SMK Al-Mujtama' Putra | `**SMK**` | `69981234` | `PUTRA` | `ACTIVE` |
| 2 | `UNIT-SMK-PI` | SMK Al-Mujtama' Putri | `**SMK**` | `69981235` | `PUTRI` | `ACTIVE` |
| 3 | `UNIT-SMP` | SMP Islam Al-Mujtama' | `**SMP**` | `20561201` | `CAMPURAN` | `ACTIVE` |
| 4 | `UNIT-MA` | Madrasah Aliyah Al-Mujtama' | `**MA**` | `13123528` | `CAMPURAN` | `ACTIVE` |
| 5 | `UNIT-MTS` | MTs Al-Mujtama' | `**MTs**` | `12123528` | `CAMPURAN` | `ACTIVE` |

## A8. `positions`

Jabatan/posisi organisasi.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| code | VARCHAR(50) UNIQUE | Kode jabatan |
| name | VARCHAR(120) | Contoh: Kepala SMK, Kepala SMP, Kaprog RPL, Wali Kelas, Guru Mapel, Guru BK |
| description | TEXT NULL | Deskripsi |
| status | VARCHAR(20) | ACTIVE, INACTIVE |

## A9. `user_assignments`

Penugasan seseorang pada unit pendidikan (`SMK`, `SMP`, dll.) dan periode tertentu.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| uuid | UUID UNIQUE | Referensi lintas aplikasi (`assignment_uuid`) |
| user\_id | BIGINT FK users.id | Pemilik penugasan |
| educational\_unit\_id | BIGINT FK educational\_units.id | Unit pendidikan tugas (`SMK`, `SMP`, dll.) |
| position\_id | BIGINT FK positions.id | Jabatan |
| start\_date | DATE | Mulai berlaku |
| end\_date | DATE NULL | Akhir berlaku |
| status | VARCHAR(20) | ACTIVE, ENDED, CANCELLED |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Relasi: `users` 1:M `user_assignments`; `educational_units` 1:M `user_assignments`; `positions` 1:M `user_assignments`.

## A10. `applications`

Daftar aplikasi yang terhubung ke SSO.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| uuid | UUID UNIQUE | Identitas aplikasi |
| code | VARCHAR(50) UNIQUE | akademik\_terpadu, portal\_wali |
| name | VARCHAR(120) | Nama aplikasi |
| client\_id | VARCHAR(150) UNIQUE | OAuth/OIDC client ID |
| client\_secret\_hash | VARCHAR(255) NULL | Hash secret bila confidential client |
| redirect\_uris | JSONB | URI callback yang diizinkan |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A11. `user_sessions` (opsional bila pengelolaan sesi dibuat sendiri)

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| user\_id | BIGINT FK users.id | Pemilik sesi |
| session\_hash | VARCHAR(255) UNIQUE | Hash identifier/token sesi |
| expires\_at | TIMESTAMP | Waktu kedaluwarsa |
| revoked\_at | TIMESTAMP NULL | Waktu pencabutan |
| ip\_address | INET NULL | IP saat login |
| user\_agent | TEXT NULL | Informasi perangkat |
| created\_at | TIMESTAMP | Dibuat |

Jika menggunakan identity provider/OIDC yang sudah matang, ikuti mekanisme sesi provider dan hindari membuat sistem sesi paralel yang tidak diperlukan.

---

# BAGIAN B — DATABASE AKADEMIK TERPADU (`akademik_db`: Akademik + Absensi + Kesiswaan)

Seluruh operasional Akademik/Kurikulum, Absensi Gerbang RFID, Jurnal Mapel, Perizinan, dan Poin Kesiswaan digabung ke dalam satu database: `**akademik_db**`. Karena berada pada satu database yang sama, relasi antar-tabel seperti jadwal (`academic_schedules`) ke pertemuan tatap muka (`lesson_meetings`) serta kelas (`classes`) ke poin siswa (`student_point_records`) memakai **Foreign Key SQL lokal**, sedangkan referensi identitas civitas & unit pendidikan merujuk ke `datacenter_db` via UUID.

---

## SUB-BAGIAN B.1 — PROYEKSI IDENTITAS & AKADEMIK KURIKULUM

## B1. `people`

Proyeksi civitas dari `datacenter_db` untuk lookup cepat absensi dan anggota rombel.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| central\_user\_uuid | UUID UNIQUE | UUID `users.uuid` dari Data Center |
| educational\_unit\_uuid | UUID | UUID unit pendidikan (`SMK`, `SMP`, dll.) dari Data Center |
| person\_type | VARCHAR(20) | STUDENT, TEACHER, STAFF |
| full\_name | VARCHAR(160) | Nama tampilan |
| person\_number | VARCHAR(50) NULL | NIS / NIY / NIP |
| guardian\_phone | VARCHAR(30) NULL | Nomor WA wali untuk notifikasi cepat |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| synced\_at | TIMESTAMP NULL | Sinkronisasi terakhir |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## B2. `academic_years` & `semesters`

*   `academic_years`: `id PK`, `uuid UNIQUE`, `name` (contoh: `2026/2027`), `start_date`, `end_date`, `is_active` (hanya 1 aktif).
*   `semesters`: `id PK`, `academic_year_id FK`, `name` (`GANJIL` / `GENAP`), `start_date`, `end_date`, `status` (`ACTIVE`, `SCHEDULED`, `CLOSED`).

## B3. `majors` (Kompetensi Keahlian / Jurusan)

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID jurusan |
| uuid | UUID UNIQUE | Referensi modul |
| educational\_unit\_uuid | UUID | Unit pendidikan pemilik jurusan (contoh unit `SMK`) |
| code | VARCHAR(20) UNIQUE | Contoh: `RPL`, `TKJ`, `TB`, `DKV`, `AKL` |
| name | VARCHAR(150) | Nama kompetensi keahlian |
| field | VARCHAR(120) | Bidang keahlian |
| head\_teacher\_uuid | UUID NULL | UUID Kaprog dari Data Center |
| accreditation | VARCHAR(20) | Akreditasi (`A`, `B+`, dsb.) |
| spmb\_quota | SMALLINT | Kuota daya tampung baru |
| status | VARCHAR(20) | ACTIVE, INACTIVE |

## B4. `classes` (Rombel) & `class_students`

| Kolom (`classes`) | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID kelas |
| class\_uuid | UUID UNIQUE | Identitas unik rombel |
| educational\_unit\_uuid | UUID | Unit pendidikan (`SMK`, `SMP`, `MA`, `MTs`) |
| academic\_year\_id | BIGINT FK academic\_years.id | Tahun ajaran |
| major\_id | BIGINT FK majors.id NULL | Diisi untuk **SMK**, boleh NULL untuk **SMP / MTs** |
| class\_code | VARCHAR(40) | Kode rombel (`XII-RPL-1`, `VIII-A-SMP`) |
| class\_name | VARCHAR(100) | Nama rombel (`XII RPL 1`, `VIII A`) |
| grade\_level | VARCHAR(10) | Tingkat kelas (`X`/`XI`/`XII` untuk SMK, `VII`/`VIII`/`IX` untuk SMP) |
| gender\_group | VARCHAR(20) | `PUTRA`, `PUTRI`, atau `CAMPURAN` |
| capacity | SMALLINT | Kapasitas kursi |
| status | VARCHAR(20) | ACTIVE, INACTIVE, ARCHIVED |

**Contoh Data** `**classes**` **lintas unit pendidikan:**

| id | class\_code | class\_name | grade\_level | unit (educational\_unit\_uuid) | major | gender\_group |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `XII-RPL-1` | XII RPL 1 | `XII` | `UNIT-SMK-PA` (**SMK**) | `RPL` | `PUTRA` |
| 2 | `X-TB-1` | X Tata Busana 1 | `X` | `UNIT-SMK-PI` (**SMK**) | `TB` | `PUTRI` |
| 3 | `VIII-A-SMP` | Kelas VIII A | `VIII` | `UNIT-SMP` (**SMP**) | `NULL` _(Non-Kejuruan)_ | `CAMPURAN` |

*   `class_students`: `id PK`, `class_id FK classes.id`, `person_id FK people.id`, `start_date`, `end_date NULL`, `enrollment_status` (`ACTIVE`, `MOVED`, `PROMOTED`, `GRADUATED`, `MUTATED_OUT`).

## B4b. `homeroom_assignments` (Plotting Wali Kelas & Konselor BK)

Tabel khusus plotting Wali Kelas dan Konselor BK per rombel per Tahun Ajaran / Semester agar riwayat pergantian wali kelas terdokumentasi dan menjadi dasar scope `CLASS` pada aplikasi.

*   `homeroom_assignments`: `id PK`, `assignment_uuid UNIQUE`, `class_id FK classes.id`, `academic_year_id FK academic_years.id`, `semester_id FK semesters.id NULL`, `homeroom_person_id FK people.id`, `counselor_person_id FK people.id NULL`, `sk_number`, `start_date`, `end_date NULL`, `is_active BOOLEAN`, `assigned_by_uuid`.

## B5. `subjects`, `teacher_subject_assignments`, `academic_schedules`

*   `subjects`: `id PK`, `subject_code`, `subject_name`, `subject_type` (`Kejuruan Produktif`, `Muatan Nasional`, `Kejuruan`, `Mulok`), `weekly_hours`, `lead_teacher_uuid`.
*   `teacher_subject_assignments`: `id PK`, `person_id FK people.id`, `subject_id FK subjects.id`, `class_id FK classes.id NULL`, `academic_year_id FK academic_years.id`.
*   `academic_schedules`: `id PK`, `schedule_uuid UNIQUE`, `class_id FK`, `subject_id FK`, `academic_year_id FK`, `semester_id FK`, `teacher_person_id FK people.id`, `day_of_week`, `jp_slot`, `start_time`, `end_time`, `room_name`.

## B6. `academic_calendar_events`, `class_promotions`, `student_mutations`, `graduation_batches`

*   `academic_calendar_events`: `id PK`, `academic_year_id FK`, `educational_unit_uuid NULL`, `title`, `event_type` (`PKL`, `EXAM`, `HOLIDAY`, `EVENT`), `scope_type` (`ALL`, `JURUSAN`, `TINGKAT`, `ROMBEL`), `target_scope_json JSONB`, `start_date`, `end_date`, `affects_attendance BOOLEAN`.
*   `class_promotions`: `id PK`, `academic_year_id FK`, `from_class_id FK classes.id`, `to_class_id FK classes.id`, `promoted_count`, `executed_by_uuid`, `executed_at`.
*   `student_mutations`: `id PK`, `mutation_uuid UNIQUE`, `person_id FK people.id`, `academic_year_id FK`, `from_class_id FK classes.id NULL`, `target_class_id FK classes.id NULL`, `mutation_type` (`MUTATION_IN`, `MUTATION_OUT`, `INTERNAL_TRANSFER`), `effective_date`, `external_school_name`, `certificate_number`, `reason`, `verification_status` (`PENDING`, `VERIFIED`, `COMPLETED`, `REJECTED`).
*   `graduation_batches`: `id PK`, `academic_year_id FK`, `educational_unit_uuid`, `generation_label`, `total_graduated`, `decided_by_uuid`, `graduated_at`.

---

## SUB-BAGIAN B.2 — ABSENSI GERBANG RFID, JURNAL MAPEL & PERIZINAN

Semua tabel operasional kehadiran fisik dan pembelajaran tinggal langsung di dalam `akademik_db`:

*   `attendance_cards`: `id PK`, `person_id FK people.id NULL`, `uid UNIQUE`, `chip_type`, `allowed_terminals_json`, `status` (`ACTIVE`, `UNLINKED`, `BLOCKED`, `LOST`), `block_reason`.
*   `attendance_devices`: `id PK`, `educational_unit_uuid`, `device_code UNIQUE`, `device_name`, `device_type` (`GATE_IN`, `GATE_OUT`, `MULTI_DIRECTION`), `device_token_hash`, `ip_address`, `status`.
*   `attendance_events`: `id PK`, `event_uuid UNIQUE`, `person_id FK people.id`, `card_id FK attendance_cards.id`, `device_id FK attendance_devices.id`, `event_type` (`CHECK_IN`, `CHECK_OUT`), `event_time`, `source` (`RFID`, `MANUAL`), `validation_status` (`VALID`, `REJECTED`, `REVIEW`).
*   `student_daily_attendances`: `id PK`, `attendance_uuid UNIQUE`, `person_id FK people.id`, `educational_unit_uuid`, `attendance_date`, `first_check_in_event_id FK`, `last_check_out_event_id FK`, `attendance_status`.
*   `teacher_assignment_attendances`: `id PK`, `attendance_uuid UNIQUE`, `person_id FK people.id`, `assignment_uuid`, `work_date`, `first_check_in_event_id FK`, `last_check_out_event_id FK`, `attendance_status`.
*   `lesson_meetings` _(terhubung FK ke_ `_academic_schedules.id_`_,_ `_classes.id_`_,_ `_subjects.id_`_,_ `_people.id_`_)_: `id PK`, `meeting_uuid UNIQUE`, `schedule_id FK`, `class_id FK`, `subject_id FK`, `teacher_person_id FK`, `meeting_number (1..16)`, `meeting_date`, `journal_topic`, `status` (`DRAFT`, `FINALIZED`).
*   `lesson_meeting_attendances`: `id PK`, `lesson_meeting_id FK lesson_meetings.id`, `person_id FK people.id`, `daily_attendance_id FK student_daily_attendances.id NULL`, `recommended_status`, `final_status`, `is_overridden`, `override_reason`.
*   `attendance_permissions` & `permission_targets`: pengajuan izin (`SAKIT`, `IZIN`, `DISPENSASI`, `TUGAS_LUAR`, `LOMBA`) dan target unit/kelas/pertemuan yang terdampak.
*   `attendance_rules`, `automatic_attendance_rules`, `notification_logs`, `attendance_audit_logs`.

---

## SUB-BAGIAN B.3 — KESISWAAN, PRESTASI & PELANGGARAN DISIPLIN

*   `achievement_categories`: `id PK`, `name`, `level`, `default_points (+)`, `description`.
*   `violation_categories`: `id PK`, `name`, `severity` (`Ringan`, `Sedang`, `Berat`), `default_points (-)`, `default_sanction`.
*   `student_point_records`: `id PK`, `person_id FK people.id`, `class_id FK classes.id NULL`, `kind` (`PRESTASI` | `PELANGGARAN`), `achievement_category_id FK NULL`, `violation_category_id FK NULL`, `title`, `points`, `handler_name`, `sanction`, `status` (`Terverifikasi`, `Dalam Pembinaan`, `Selesai Dibina`), `recorded_at`.

---

## 11\. Ringkasan Relasi Database

### 11.1 Data Center (`datacenter_db`)

| Relasi | Jenis |
| --- | --- |
| `users` → `person_profiles` | 1:1 |
| `users` → `students` | 1:0..1 |
| `students` → `student_guardians` | 1:M |
| `users` → `teachers` | 1:0..1 |
| `users` → `staff` | 1:0..1 |
| `educational_units` ("SMK", "SMP", dll.) → `students`, `teachers`, `user_assignments` | 1:M |
| `users` → `user_assignments` ← `positions` | M:N (dengan periode tugas) |
| `users` ↔ `roles` ↔ `permissions` | M:N melalui `user_role_assignments` & `role_permissions` |

### 11.2 Akademik Terpadu (`akademik_db` — Akademik + Absensi + Kesiswaan)

| Relasi | Jenis |
| --- | --- |
| `academic_years` → `semesters`, `classes`, `homeroom_assignments`, `academic_calendar_events`, `class_promotions`, `student_mutations`, `graduation_batches` | 1:M (FK lokal) |
| `majors` → `classes` | 1:M (FK lokal; `major_id` NULL untuk unit SMP/MTs) |
| `classes` ↔ `people` | M:N melalui `class_students` (anggota rombel) & `homeroom_assignments` (Wali Kelas + Konselor BK) |
| `people` → `student_mutations` ← `classes` | 1:M (FK lokal catatan mutasi masuk/keluar/pindah unit) |
| `classes`, `subjects`, `semesters`, `people` → `academic_schedules` → `lesson_meetings` → `lesson_meeting_attendances` | 1:M (FK lokal end-to-end) |
| `people` → `attendance_cards`, `attendance_events`, `student_daily_attendances`, `automatic_attendance_rules`, `notification_logs` | 1:M (FK lokal) |
| `attendance_devices`, `attendance_cards` → `attendance_events` | 1:M (FK lokal) |
| `attendance_permissions` → `permission_targets` | 1:M (FK lokal) |
| `achievement_categories` / `violation_categories` → `student_point_records` ← `people`, `classes` | 1:M (FK lokal) |
| Integrasi ke `datacenter_db` (`people.central_user_uuid`, `educational_unit_uuid`, `assignment_uuid`) | Referensi UUID lintas DB via API / Sync |

---

## 12\. Tabel Role dan Permission

Role-permission dapat berada pada masing-masing aplikasi agar aplikasi dapat mengatur kebijakan operasionalnya secara mandiri.

### 12.1 Tabel minimum pada setiap aplikasi yang memakai RBAC

#### `roles`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| code | VARCHAR(80) | Kode role |
| name | VARCHAR(120) | Nama role |
| description | TEXT NULL | Keterangan |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

#### `permissions`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| code | VARCHAR(120) UNIQUE | Kode permission |
| name | VARCHAR(150) | Nama permission |
| module | VARCHAR(80) | Modul |
| description | TEXT NULL | Keterangan |

#### `role_permissions`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| role\_id | BIGINT FK roles.id | Role |
| permission\_id | BIGINT FK permissions.id | Permission |
| created\_at | TIMESTAMP | Dibuat |

Unique: `(role_id, permission_id)`.

#### `user_role_assignments`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| user\_uuid | UUID | Identitas pengguna dari Data Center |
| role\_id | BIGINT FK roles.id | Role |
| scope\_type | VARCHAR(30) | GLOBAL, EDUCATIONAL\_UNIT, CLASS, OWN, ASSIGNMENT |
| scope\_uuid | UUID NULL | ID unit pendidikan (`educational_units.uuid`) / kelas sesuai scope |
| valid\_from | TIMESTAMP NULL | Mulai berlaku |
| valid\_until | TIMESTAMP NULL | Berakhir |
| assigned\_by\_uuid | UUID | Pemberi role |
| status | VARCHAR(20) | ACTIVE, REVOKED, EXPIRED |
| created\_at | TIMESTAMP | Dibuat |

Unique dapat mempertimbangkan kombinasi user, role, scope, dan periode. Hindari constraint yang membuat pengguna tidak bisa memiliki role yang sama di dua unit pendidikan berbeda.

### 12.2 Contoh

Guru A memiliki:

*   `GURU_MAPEL` scope kelas tertentu.
*   `GURU_BK` scope unit pendidikan **SMK**.
*   `WALI_KELAS` scope kelas X TKJ 1.

Permission yang diperoleh merupakan gabungan permission dari role yang aktif dan berlaku pada scope permintaan. Jika dua role memberi hak berbeda, backend tetap memeriksa apakah scope role cocok dengan data yang sedang diakses.

### 12.3 Apakah user boleh membuat role sendiri?

Bisa, tetapi hanya pengguna dengan permission pengelolaan role. Sebaiknya:

*   Role sistem inti dilindungi agar tidak terhapus sembarangan.
*   Role buatan admin dapat dikelola.
*   Permission yang dapat dipasang ke role dibatasi pada aplikasi dan kewenangan admin.
*   Perubahan role dicatat pada audit log.
*   Jangan izinkan pengguna memberi dirinya sendiri role administratif.

---

## 13\. Contoh Alur Otomatisasi Absensi (`akademik_db`)

### 13.1 Tap masuk normal

```
RFID Reader
   │ UID + Device Credential
   ▼
API Akademik Terpadu (POST /device/attendance-events)
   │ Validasi perangkat & educational_unit_uuid
   ▼
attendance_events
   │
   ▼
Evaluasi aturan harian (1 database)
   │
   ├── Periksa academic_calendar_events
   ├── Periksa attendance_rules & toleransi
   ├── Periksa attendance_permissions disetujui
   └── Perbarui student_daily_attendances
```

### 13.2 Siswa menjalankan tugas luar sekolah

```
Petugas membuat penugasan/izin (attendance_permissions)
          │
          ▼
Menentukan siswa, tanggal, jam, jenis tugas
          │
          ▼
Pejabat berwenang menyetujui
          │
          ▼
Status menjadi APPROVED + permission_targets
          │
          ▼
Mesin evaluasi absensi membaca pengecualian
          │
          ▼
Siswa tidak ditandai terlambat/absen
pada periode yang dikecualikan
          │
          ▼
Catatan status: OFFICIAL_DUTY / EXCUSED
```

### 13.3 Guru mengambil absensi jurnal (`P1–P16`)

```
Guru membuka pertemuan mapel (lesson_meetings)
          │
          ▼
Klik "Tarik Status Tap Gerbang & Izin"
          │
          ▼
Query SQL lokal di akademik_db
          │
          ├── student_daily_attendances (tap gerbang)
          ├── attendance_permissions (izin disetujui)
          └── academic_calendar_events (agenda/PKL)
          │
          ▼
Preview rekomendasi status di frontend
          │
          ▼
Guru memeriksa dan mengoreksi (jika perlu)
          │
          ▼
Finalize dalam satu transaksi SQL
          │
          ▼
lesson_meeting_attendances + attendance_audit_logs
```

---

## 14\. API Antarproject (`Data Center` ↔ `Akademik Terpadu`)

Contoh endpoint konseptual integrasi antara `Data Center` (`datacenter_db`) dan `Akademik Terpadu` (`akademik_db`). Nama dan format final dapat disesuaikan saat implementasi.

### 14.1 API Data Center (`datacenter_db`)

*   `GET /api/v1/me` — profil user terautentikasi + ringkasan role & penugasan aktif
*   `GET /api/v1/educational-units` — daftar unit pendidikan aktif (`SMK`, `SMP`, `MA`, `MTs`)
*   `GET /api/v1/users/{uuid}`
*   `GET /api/v1/students/{uuid}` & `GET /api/v1/students/{uuid}/guardians`
*   `GET /api/v1/teachers/{uuid}`
*   `GET /api/v1/assignments?user_uuid={uuid}`
*   `POST /oauth/token` & endpoint OIDC (`Authorization Code + PKCE`)

### 14.2 API Akademik Terpadu (`akademik_db`)

Karena **Akademik, Absensi RFID, dan Kesiswaan** berada pada satu database (`akademik_db`), modul-modul berikut berkomunikasi langsung melalui query SQL & service internal yang kohesif:

*   **Gerbang RFID & Absensi Harian:**
    *   `POST /api/v1/device/attendance-events` _(terima tap UID dari reader terautentikasi)_
    *   `GET /api/v1/students/{uuid}/daily-attendance?date=YYYY-MM-DD`
    *   `GET /api/v1/attendance/assignments/{uuid}/daily`
*   **Perizinan Siswa & Guru:**
    *   `GET /api/v1/attendance/permissions`
    *   `POST /api/v1/attendance/permissions`
    *   `POST /api/v1/attendance/permissions/{uuid}/approve`
    *   `POST /api/v1/attendance/permissions/{uuid}/reject`
*   **Akademik, Jadwal & Presensi Mapel (**`**P1–P16**`**):**
    *   `GET /api/v1/classes/{id}/students`
    *   `GET /api/v1/schedules`
    *   `POST /api/v1/lesson-meetings/{id}/attendance/pull-gate` _(1-klik tarik rekomendasi status tap gerbang & izin)_
    *   `POST /api/v1/lesson-meetings/{id}/attendance/finalize`
*   **Kesiswaan & Poin Disiplin:**
    *   `GET /api/v1/kesiswaan/records?type=ACHIEVEMENT|VIOLATION`
    *   `POST /api/v1/kesiswaan/records`

API yang mengekspos data pribadi wajib memeriksa autentikasi, permission, scope unit pendidikan (`SMK`/`SMP`), dan tujuan akses.

---

## 15\. Efisiensi, Performa, Keamanan, dan Standar Frontend

### 15.1 Strategi performa

*   Simpan event RFID sebagai log mentah (`attendance_events`) dan rekap harian (`student_daily_attendances`) sebagai data baca cepat.
*   Jangan membuat baris `lesson_meeting_attendances` untuk setiap mata pelajaran saat siswa tap gerbang. Buat baris pertemuan hanya ketika guru membuka/memvalidasi pertemuan `P1–P16`.
*   Gunakan batch query (eager loading) untuk mengambil roster kelas dan rekap absensi, hindari N+1.
*   Gunakan transaksi database untuk penyimpanan event tap, persetujuan izin, maupun finalisasi absensi pertemuan.
*   Gunakan queue untuk sinkronisasi proyeksi `people` dari Data Center, pengiriman WhatsApp/notifikasi (`notification_logs`), dan ekspor laporan berat.
*   Arsipkan event tap lama berdasarkan kebijakan retensi dan kebutuhan audit, bukan menghapus tanpa jejak.

### 15.2 Index yang disarankan

**Data Center (**`**datacenter_db**`**):**

*   `users(uuid)` UNIQUE, `users(email)` UNIQUE.
*   `educational_units(code)` UNIQUE, `educational_units(level_type)`.
*   `students(nisn)` UNIQUE, `students(educational_unit_id, gender_group)`.
*   `teachers(employee_number)` UNIQUE.
*   `user_assignments(user_id, educational_unit_id, status, start_date, end_date)`.
*   `user_role_assignments(user_id, role_id, scope_type, scope_uuid)`.

**Akademik Terpadu (**`**akademik_db**`**):**

*   `people(central_user_uuid)` UNIQUE, `people(educational_unit_uuid, person_type)`.
*   `classes(academic_year_id, educational_unit_uuid, class_code)` UNIQUE.
*   `homeroom_assignments(class_id, academic_year_id, is_active)` & `(homeroom_person_id, academic_year_id)`.
*   `class_students(class_id, person_id)` UNIQUE.
*   `student_mutations(mutation_uuid)` UNIQUE, `(person_id, academic_year_id, mutation_type)`.
*   `academic_schedules(class_id, day_of_week, start_time)` & `academic_schedules(teacher_person_id, day_of_week, start_time)`.
*   `lesson_meetings(schedule_id, meeting_number)` UNIQUE.
*   `lesson_meeting_attendances(lesson_meeting_id, person_id)` UNIQUE.
*   `attendance_cards(uid)` UNIQUE.
*   `attendance_events(event_uuid)` UNIQUE, `(person_id, event_time)`, `(device_id, event_time)`.
*   `student_daily_attendances(person_id, attendance_date)` UNIQUE.
*   `teacher_assignment_attendances(assignment_uuid, work_date)` UNIQUE.
*   `attendance_permissions(person_id, start_at, end_at, status)`.
*   `student_point_records(person_id, kind, recorded_at)`.

### 15.3 Keamanan perangkat RFID

*   Setiap perangkat memiliki identitas (`device_code`) dan token autentikasi unik (`device_token_hash`).
*   Simpan hash token perangkat, bukan token mentah; sediakan rotasi dan pencabutan token.
*   Unit pendidikan (`educational_unit_uuid`) ditentukan dari perangkat terdaftar di server, bukan payload bebas client.
*   Terapkan rate limit, idempotency (`event_uuid`), dan debounce tap berulang.
*   Sediakan mode offline pada perangkat gerbang dengan antrean lokal dan sinkronisasi idempotent.

### 15.4 Audit trail kritis

Audit wajib dicatat pada `attendance_audit_logs` / `activity_logs` untuk:

*   Perubahan atau override status absensi harian dan pertemuan mapel.
*   Persetujuan/penolakan izin & pengecualian tugas luar.
*   Pembuatan/perubahan jadwal pelajaran & kalender akademik.
*   Finalisasi dan revisi jurnal pertemuan guru.
*   Perubahan role, scope unit pendidikan (`SMK`/`SMP`), dan permission.
*   Aktivasi/pemblokiran kartu RFID dan perangkat reader.
*   Eksekusi promosi kenaikan kelas (`class_promotions`) dan kelulusan alumni (`graduation_batches`).

### 15.5 Standar Keamanan Frontend React (`SECURITY.md`)

Selain keamanan API/database, lapisan antarmuka React + Redux menerapkan standar pada `SECURITY.md` dan `resources/js/utils/security.js`:

*   **Anti-Race Condition (**`**useActionLock**`**)**: Mutex lock `runLocked()` pada setiap mutasi form dan aksi persetujuan/promosi untuk mencegah klik ganda atau transaksi tumpang tindih.
*   **CSV Formula Injection (**`**sanitizeCsvCell**`**)**: Menetralkan sel CSV ekspor yang diawali `=`, `+`, `-`, `@`, `\t`, atau `\r` (CWE-1236).
*   **Upload Foto Aman (**`**validateImageFile**`**,** `**isSafeImageDataUrl**`**)**: Hanya mengizinkan `JPEG`, `PNG`, `WEBP` maksimal 2 MB dan memblokir berkas SVG.
*   **Sanitasi Input & Allowlist (**`**sanitizeText**`**,** `**sanitizeCode**`**,** `**clampNumber**`**,** `**pickAllowedFields**`**,** `**isSafeHref**`**)**: Menghindari Prototype Pollution, URL `javascript:`, dan overflow angka.

---

## 16\. Kebijakan Bisnis yang Harus Diputuskan Lembaga

Beberapa aturan operasional perlu disahkan oleh pihak yayasan/sekolah sebelum deployment produksi:

1.  Jam masuk resmi siswa per unit pendidikan (`SMK`, `SMP`, `MA`, `MTs`) dan per kelompok Putra/Putri.
2.  Toleransi keterlambatan (menit) dan aturan pemotongan poin disiplin.
3.  Jam batas penentuan status `ABSENT` otomatis.
4.  Apakah tap keluar (pulang) diwajibkan untuk validasi kehadiran penuh.
5.  Mekanisme dispensasi siswa yang keluar gerbang sebelum pelajaran selesai.
6.  Apakah siswa dengan status `TUGAS_LUAR` / `LOMBA` otomatis dikecualikan dari seluruh sesi mapel pada rentang jam tersebut.
7.  Wewenang persetujuan izin bertingkat (Wali Kelas vs BK vs Kesiswaan vs Kepala Unit).
8.  Apakah izin dapat diajukan/disetujui secara retroaktif.
9.  Kewajiban tap guru per penugasan unit pendidikan (misal guru mengajar di `SMK` pagi dan `SMP` siang).
10.  Penanganan fallback saat perangkat RFID rusak atau jaringan lokal terputus.
11.  Batas waktu revisi absensi pertemuan `P1–P16` setelah difinalisasi guru.

---

## 17\. Tahapan Implementasi yang Direkomendasikan

### Fase 1 — Fondasi Data Center (`datacenter_db`)

*   Menyiapkan project & database `datacenter_db`.
*   Master unit pendidikan (`educational_units`: `SMK`, `SMP`, `MA`, `MTs`), jabatan (`positions`), dan penugasan (`user_assignments`).
*   Identitas civitas terpusat (`users`, `person_profiles`, `students`, `student_guardians`, `teachers`, `staff`).
*   SSO/OAuth 2.0 + OIDC, registrasi aplikasi (`applications`), dan struktur RBAC (`roles`, `permissions`, `user_role_assignments`).

### Fase 2 — Inti Akademik Terpadu & Sinkronisasi (`akademik_db`)

*   Menyiapkan project & database `akademik_db`.
*   Sinkronisasi proyeksi civitas lokal (`people`) dengan `central_user_uuid` + `educational_unit_uuid`.
*   Master tahun ajaran, semester aktif, jurusan, rombel (`classes`), penempatan siswa (`class_students`), mapel, dan jadwal pelajaran.

### Fase 3 — Gerbang RFID & Perizinan Terintegrasi (`akademik_db`)

*   Manajemen kartu RFID (`attendance_cards`) dan perangkat reader per unit (`attendance_devices`).
*   Endpoint tap event (`attendance_events`), rekap harian siswa (`student_daily_attendances`), dan absensi penugasan guru (`teacher_assignment_attendances`).
*   Modul perizinan (`attendance_permissions`), target pengecualian (`permission_targets`), serta aturan otomatis (`automatic_attendance_rules`).

### Fase 4 — Jurnal Mapel (`P1–P16`), Kesiswaan & Promosi (`akademik_db`)

*   Pembentukan pertemuan mapel `P1–P16` (`lesson_meetings`) dan tarik data tap gerbang 1-klik (`lesson_meeting_attendances`).
*   Modul Kesiswaan terpisah (`achievement_categories`, `violation_categories`, `student_point_records`).
*   Alur kenaikan kelas massal (`class_promotions`) dan kelulusan alumni (`graduation_batches`).

### Fase 5 — Penguatan Keamanan, Pelaporan & Observability

*   Verifikasi RBAC per scope (`GLOBAL`, `EDUCATIONAL_UNIT`, `CLASS`, `OWN`, `ASSIGNMENT`).
*   Dashboard analitik, ekspor laporan aman anti-formula-injection, notifikasi WhatsApp, serta uji backup & restore kedua database.

---

## 18\. Rekomendasi Teknologi

*   **Backend:** Laravel (PHP 8.5) terpisah antara project Data Center dan project Akademik Terpadu.
*   **Frontend:** React 19 + Inertia.js + Vite + Redux Toolkit (diterapkan sesuai standar `SECURITY.md`).
*   **Database:** PostgreSQL (2 database logis/fisik terpisah: `datacenter_db` dan `akademik_db`).
*   **Authentication/SSO:** OpenID Connect / OAuth 2.0 (`Authorization Code Flow + PKCE`).
*   **Queue & Cache:** Laravel Queue (database queue untuk tahap awal, Redis saat beban sinkronisasi & notifikasi meningkat).
*   **RFID Integration:** REST API HTTPS dengan token perangkat ter-hash dan mekanisme antrean offline lokal.

Pendekatan **2 Project Terpisah (**`**Data Center**` **+** `**Akademik Terpadu**`**)** menghindari kompleksitas microservices berlebihan sekaligus menjaga pemisahan identitas terpusat dari transaksi operasional harian.

---

## 19\. Keputusan Desain Utama

1.  Sistem ini ditujukan untuk **lembaga sekolah menengah multi-unit** (`SMK`, `SMP`, `MA`, `MTs`, termasuk pembagian unit Putra/Putri), sehingga **entitas** `**campuses**` **dihapus** dan digantikan sepenuhnya oleh `educational_units`.
2.  Arsitektur dikonsolidasikan menjadi **2 database / 2 project**: **Data Center (**`**datacenter_db**`**)** dan **Akademik Terpadu (**`**akademik_db**` **\= Akademik + Absensi RFID + Kesiswaan)**.
3.  `Data Center` menjadi _Single Source of Truth_ untuk identitas civitas (`users`, `students`, `teachers`, `staff`), master `educational_units`, SSO, dan hak akses dasar.
4.  Penggabungan Akademik, Absensi RFID, dan Kesiswaan di dalam `akademik_db` memungkinkan jadwal, roster kelas, pertemuan mapel `P1–P16`, rekap tap gerbang, izin siswa, dan poin pelanggaran/prestasi terhubung langsung dengan **Foreign Key SQL lokal** tanpa join lintas jaringan.
5.  Sistem tetap bebas modul ajar (LMS) agar fokus pada tata kelola kurikulum, penjadwalan, kehadiran nyata, dan pembinaan siswa.
6.  Integrasi antara `datacenter_db` dan `akademik_db` menggunakan UUID (`central_user_uuid`, `educational_unit_uuid`, `assignment_uuid`), API terotorisasi, dan sinkronisasi proyeksi `people`.
7.  Event RFID mentah (`attendance_events`) selalu disimpan terpisah dari rekap harian (`student_daily_attendances`) demi audit dan perhitungan ulang.

---

## 20\. Artefak Diagram Database (`dbdiagram.io` & `draw.io`)

Rancangan visual dan definisi skema database tersedia dalam dua format berikut:

1.  **Kode DBML Khusus Database Akademik Terpadu (**`**akademik_db**` **saja) untuk** `**https://dbdiagram.io/d**`**:**
    *   File: [`docs/database.dbdiagram.dbml`](file:///opt/lampp/htdocs/smk-pro/docs/database.dbdiagram.dbml)
    *   **Cakupan:** Murni **30 tabel** `**akademik_db**` (`proyeksi_identitas_lokal`, `akademik_kurikulum_mutasi` termasuk `homeroom_assignments` & `student_mutations`, `absensi_rfid_izin_jurnal`, serta `kesiswaan_disiplin`). **Tabel Data Center (**`**datacenter_db**`**) tidak dicampurkan** di file ini dan cukup direferensikan melalui kolom `*_uuid`.
    *   Cara pakai: Buka [https://dbdiagram.io/d](https://dbdiagram.io/d), lalu salin-tempel (_paste_) atau impor seluruh isi file `docs/database.dbdiagram.dbml`.
2.  **Diagram ERD Aplikasi draw.io / diagrams.net:**
    *   File: [`docs/database-erd-smk-pro.drawio`](file:///opt/lampp/htdocs/smk-pro/docs/database-erd-smk-pro.drawio)
    *   Menampilkan arsitektur menyeluruh 2 database terpisah (`datacenter_db` dan `akademik_db`) beserta penghubung UUID lintas project.

---

## 21\. Catatan Penutup

Blueprint Versi 3.0 ini menyederhanakan arsitektur menjadi **2 database utama (**`**datacenter_db**` **dan** `**akademik_db**`**)** dan mengganti istilah kampus menjadi `**educational_units**` dengan contoh jenjang nyata seperti **SMK**, **SMP**, **MA**, dan **MTs**.

Urutan implementasi paling aman adalah membangun `**datacenter_db**` **(Data Center)** terlebih dahulu agar identitas UUID, master unit pendidikan, wali siswa, dan SSO stabil sebelum dikonsumsi oleh `**akademik_db**` **(Akademik Terpadu)** saat implementasi backend penuh.