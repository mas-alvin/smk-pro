# BLUEPRINT SISTEM INFORMASI TERINTEGRASI SMK (DATA CENTER + AKADEMIK TERPADU)

## Arsitektur 2 Database, SSO, RBAC, Unit SMK Putra & Putri, Jurusan PPLG & TBS, Absensi RFID, Manajemen Perizinan, Rekap Guru BK, Keamanan React, dan Rancangan DBML / draw.io

**Versi dokumen:** 3.2  
**Tanggal:** 2 Desember 2026  
**Status:** Blueprint Final — Arsitektur **2 Project (`datacenter_db` + `akademik_db`)** dengan Dokumen Rancangan Database Terpisah ([`docs/blueprint_db_datacenter.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_datacenter.md) & [`docs/blueprint_db_akademik.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_akademik.md)), Unit SMK Putra & Putri, Jurusan **`PPLG` & `TBS`**, Identitas **`NISN` & `NIP`**, Pure React Redux State, Standar Keamanan (`SECURITY.md`), Ekspor Excel/PDF Rapi, serta Artefak DBML (`docs/database.dbdiagram.dbml` — 33 Tabel, 87 FK) & draw.io (`docs/database-erd-smk-pro.drawio`)

---

## 1\. Ringkasan Eksekutif

Dokumen ini merupakan blueprint sistem informasi terintegrasi untuk **SMK Al-Mujtama' (E-SMK AMT)** dengan pembagian operasional **Unit SMK Putra (**`**UNIT-SMK-PA**`**)** dan **Unit SMK Putri (**`**UNIT-SMK-PI**`**)**, yang menyelenggarakan kompetensi keahlian **PPLG (Putra & Putri)** serta **TBS (Putri)** pada periode aktif **T.A. 2026/2027 • Semester Ganjil**. Sistem dirancang sebagai **dua project utama dengan dua database terpisah** agar batas tanggung jawab jelas dan integrasi operasional berjalan efisien:

1.  **Data Center (**`**datacenter_db**`**)** — pusat identitas global (`users.uuid`), data induk civitas (`students` dengan **NISN**, `student_guardians`, `teachers` dan `staff` dengan **NIP**), **master unit pendidikan (**`**educational_units**`**:** `**UNIT-SMK-PA**` **dan** `**UNIT-SMK-PI**`**)**, jabatan (`positions`), penugasan unit (`user_assignments`), SSO/OAuth 2.0 (`applications`, `user_sessions`), serta RBAC (`roles`, `permissions`, `role_permissions`, `user_role_assignments`).
2.  **Akademik Terpadu (**`**akademik_db**`**)** — menggabungkan **Akademik & Kurikulum**, **Absensi & Gerbang RFID (**`**attendance**`**,** `**journal_attendance**`**)**, **Manajemen Perizinan**, **Kesiswaan & Disiplin**, serta **Rekapitulasi & Tindak Lanjut Guru BK** ke dalam satu database terpadu (`33 tabel`, `87 relasi FK lokal`). Dengan penggabungan ini, jadwal pelajaran, penempatan rombel, pertemuan KBM (`P1–P16`), event tap RFID, rekap harian, perizinan, catatan poin prestasi/pelanggaran, dan tindak lanjut konseling BK saling terhubung melalui **Foreign Key SQL lokal**, sementara referensi civitas dan unit pendidikan merujuk ke `datacenter_db` melalui UUID.

Kedua aplikasi tetap terpisah secara kredensial dan deployment, berkomunikasi melalui API, SSO/OIDC, UUID, dan sinkronisasi proyeksi civitas (`people`). Tidak ada Foreign Key SQL lintas database. Seluruh relasi aktor lokal (`*_person_id`) di `akademik_db` selalu merujuk ke `people.id`, **bukan** ke `users.id`.

Sistem akses mendukung satu akun dengan banyak role sesuai unit SMK, kelas, atau penugasan. Sistem perizinan mendukung pengajuan dinamis berdasarkan master **Jenis Perizinan** (`permission_types`: Sakit, Izin, Dispensasi, Tugas Luar) tanpa membuat event tap RFID palsu.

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
*   Data siswa (NISN), wali siswa, guru & staf (NIP), unit pendidikan (**Unit SMK Putra** & **Unit SMK Putri**), dan penugasan.
*   SSO antara Data Center dan Akademik Terpadu.
*   Role dan permission berbasis unit SMK (`EDUCATIONAL_UNIT`) & kelas (`CLASS`).
*   Sinkronisasi proyeksi civitas (`people`) ke Akademik Terpadu (`akademik_db`).
*   Perangkat RFID per unit SMK Putra & Putri.
*   Pencatatan tap masuk/keluar & input manual piket.
*   Rekap absensi harian siswa, guru/staf lintas unit, serta rekap rombel & mapel terfokus untuk **Guru BK** (`/presensi/rekap`) lengkap dengan ekspor Excel (`.xls`) dan PDF rapi.
*   Manajemen perizinan terstruktur (**Perizinan** & master **Jenis Perizinan**) beserta aturan presensi otomatis terjadwal.
*   Manajemen kelas, siswa per kelas, jurusan (**PPLG** Putra/Putri & **TBS** Putri), mata pelajaran, jadwal, sesi pelajaran (`P1–P16`), serta kelulusan kelas XII lintas jurusan.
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
│  Civitas (students[NISN], guardians, teachers[NIP],staff)│
│  Educational Units (UNIT-SMK-PA, UNIT-SMK-PI), Positions │
│  Assignments (user_assignments), RBAC (roles/perms)      │
└────────────────────────────┬─────────────────────────────┘
                             │
                API / OAuth2 SSO / UUID Sync
                             │
┌────────────────────────────▼─────────────────────────────┐
│                   AKADEMIK TERPADU                       │
│     (Akademik + Absensi RFID + Perizinan + Kesiswaan)    │
│                      akademik_db                         │
│                                                          │
│  [Akademik]   academic_years, semesters, majors(PPLG/TBS)│
│               classes, homeroom_assignments, students,   │
│               schedules, teacher_unit_assignments,       │
│               promotions, mutations, graduation_batches  │
│  [Absensi]    people, cards, devices, events, daily_att, │
│               lesson_meetings, permission_types, perms,  │
│               rules, automatic_rules, notification_logs  │
│  [Kesiswaan]  achievement_categories, violation_cats,    │
│               student_point_records, bk_follow_ups       │
└──────────────────────────────────────────────────────────┘
```

### 4.1 Project 1 — Data Center (`datacenter_db`)

**Tanggung jawab:** sumber kebenaran tunggal (_Single Source of Truth_) bagi identitas civitas, unit pendidikan, SSO, dan hak akses dasar.

Data yang dimiliki:

*   Akun pengguna (`users`) dan profil pribadi (`person_profiles`).
*   Data induk siswa (`students`), orang tua/wali (`student_guardians`), guru (`teachers`), dan staf (`staff`).
*   Unit pendidikan sekolah (`educational_units` — menyimpan unit aktif `**UNIT-SMK-PA**` **(Unit SMK Putra)** dan `**UNIT-SMK-PI**` **(Unit SMK Putri)**). **Entitas "Kampus" ditiadakan** karena lembaga adalah sekolah menengah kejuruan berbasis unit Putra/Putri, bukan perguruan tinggi.
*   Jabatan/posisi (`positions`) dan penugasan pada unit pendidikan (`user_assignments`).
*   Registrasi aplikasi SSO (`applications`, `user_sessions`) serta matriks RBAC (`roles`, `permissions`, `role_permissions`, `user_role_assignments`).

### 4.2 Project 2 — Akademik Terpadu (`akademik_db`: Akademik + Absensi + Kesiswaan)

**Tanggung jawab:** menggabungkan seluruh operasional pembelajaran, kurikulum, kehadiran gerbang RFID, absensi tatap muka mapel, perizinan, serta manajemen poin prestasi & pelanggaran siswa dalam satu database kohesif.

Data yang dimiliki:

*   **Proyeksi Civitas Lokal (**`**people**`**)**: salinan ringan identitas dari `datacenter_db` via `central_user_uuid` + `educational_unit_uuid` untuk lookup cepat.
*   **Akademik & Kurikulum**: `academic_years`, `semesters`, `majors`, `classes`, `class_students`, `subjects`, `teacher_subject_assignments`, `academic_schedules`, `academic_calendar_events`, `class_promotions`, `graduation_batches`. _(Catatan: bebas LMS/penyimpanan file tugas belajar siswa)._
*   **Absensi & Gerbang RFID**: `attendance_cards`, `attendance_devices`, `attendance_events`, `**attendance**` (rekap kehadiran harian terpadu siswa, guru & staf per unit), `lesson_meetings` & `**journal_attendance**` (_matriks 16 pertemuan & tarik status gerbang 1-klik_), `permission_types`, `attendance_permissions`, `permission_targets`, `attendance_rules`, `automatic_attendance_rules`, `notification_logs`, `attendance_audit_logs`.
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
6.  Aplikasi memuat role dan permission sesuai scope unit SMK (`UNIT-SMK-PA` / `UNIT-SMK-PI`) atau kelas yang ditugaskan.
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
*   Role dapat dibatasi oleh aplikasi, unit pendidikan (`Unit SMK Putra`, `Unit SMK Putri`), kelas, dan masa berlaku.

### 6.3 Scope akses

Role tidak cukup hanya bernama `guru` atau `admin`. Sistem harus mengetahui **di mana dan pada data apa** role itu berlaku.

Contoh:

*   Wali Kelas XII PPLG 1 (SMK Putra) hanya dapat mengakses siswa kelas XII PPLG 1.
*   Guru mata pelajaran hanya dapat mengisi jurnal pada sesi yang menjadi tanggung jawabnya.
*   Koordinator **Unit SMK Putra** hanya melihat data rombel dan presensi pada unit Putra (bukan unit **Putri**).
*   Operator Gerbang RFID unit **SMK Putri** hanya mengelola perangkat reader di unit tersebut.

Scope yang disarankan:

*   `GLOBAL`
*   `EDUCATIONAL_UNIT` _(membatasi akses per unit_ `_UNIT-SMK-PA_` _/_ `_UNIT-SMK-PI_`_)_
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
4.  Backend menentukan unit pendidikan (`educational_unit_uuid`, yaitu **Unit SMK Putra** atau **Unit SMK Putri**) berdasarkan perangkat terdaftar di server, bukan payload bebas client.
5.  Backend mencari kartu aktif (`attendance_cards`) dan proyeksi civitas (`people`).
6.  Backend memeriksa duplikasi tap/idempotency (`event_uuid`) dan aturan debounce.
7.  Backend menyimpan event mentah (`attendance_events`).
8.  Backend memperbarui rekap harian pada tabel `**attendance**` secara transaksional.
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

Jika kedua unit mewajibkan kehadiran fisik, bukti kehadiran dicatat pada masing-masing baris `**attendance**` (dengan `teacher_unit_assignment_id` & `educational_unit_uuid` masing-masing unit).

### 8.4 Rekap harian siswa

Rekap harian dibentuk dari event mentah dan aturan sekolah:

*   Tap pertama masuk (`first_check_in_event_id`).
*   Tap keluar terakhir (`last_check_out_event_id`).
*   Unit pendidikan (`UNIT-SMK-PA` / `UNIT-SMK-PI`).
*   Kalender akademik (`academic_calendar_events`).
*   Aturan keterlambatan (`attendance_rules`).
*   Izin/penugasan yang disetujui (`attendance_permissions`).

Rekap harian tidak menggantikan event mentah. Event mentah tetap disimpan untuk audit dan perhitungan ulang.

---

## 9\. Modul Akademik, Kurikulum & Kesiswaan Terpadu (`akademik_db`)

### 9.1 Ruang Lingkup Manajemen Akademik & Kesiswaan

Karena **Akademik, Absensi RFID, dan Kesiswaan** terpadu dalam satu database (`akademik_db`), seluruh data rombel, jadwal, pertemuan mapel, izin, serta pembinaan karakter siswa saling terhubung dengan **Foreign Key SQL lokal**. Sistem ini tetap **tidak memuat modul pembelajaran/materi ajar (LMS)**.

Fitur inti terpadu di `akademik_db`:

*   **Manajemen Tahun Ajaran & Semester**: Aktivasi periode akademik aktif (`2026/2027 • GANJIL`/`GENAP`) secara atomik agar seluruh kalender, rombel, dan penjadwalan merujuk satu periode aktif.
*   **Manajemen Jurusan & Kompetensi Keahlian (**`**majors**`**)**: Pengelolaan program keahlian SMK yaitu `**PPLG**` **(Putra & Putri)** dan `**TBS**` **(Putri)**, penetapan Ketua Program (Kaprog), akreditasi, dan daya tampung SPMB.
*   **Kelas & Rombel (**`**classes**`**)**: Rombongan belajar Unit SMK Putra dan Unit SMK Putri (`X/XI/XII PPLG`, `X/XI/XII TBS`), lengkap dengan wali kelas, guru BK pendamping (`homeroom_assignments`), dan kapasitas siswa.
*   **Penempatan Siswa (**`**class_students**`**)**: Mapping siswa aktif ke rombel per tahun ajaran (`academic_year_id`, `class_id`, `person_id`).
*   **Struktur Mata Pelajaran (**`**subjects**`**)**: Kelompok kurikulum (`Kejuruan Produktif`, `Muatan Nasional`, `Kejuruan`, `Mulok`) beserta beban jam per minggu (`JP`).
*   **Penugasan Guru Pengampu (**`**teacher_subject_assignments**`**) & Penugasan Unit (**`**teacher_unit_assignments**`**)**: Penetapan guru pengampu mapel serta aturan tap gerbang sesi pagi/siang untuk guru **Unit SMK Putra**, **Unit SMK Putri**, maupun **Lintas Unit Pa/Pi** (dengan auto-tarik jadwal dari `academic_schedules` + tombol manual `Tarik Ulang Jadwal`).
*   **Jadwal Pelajaran Mingguan (**`**academic_schedules**`**)**: Matriks jadwal KBM (`Matriks Penuh`, `Fokus 1 Hari`, `Tabel Rinci`) dengan deteksi bentrok guru dan ruangan.
*   **Kalender Akademik (**`**academic_calendar_events**`**)**: Tampilan kalender bulanan interaktif dan tabel agenda (`PKL`, `EXAM`, `HOLIDAY`, `EVENT`) dengan sasaran spesifik per jurusan, tingkat, rombel, atau unit SMK.
*   **Kenaikan Kelas & Kelulusan Lintas Jurusan (**`**class_promotions**`**,** `**graduation_batches**`**,** `**graduation_batch_students**`**)**: Alur promosi kelas massal (`X → XI → XII`) serta penetapan kelulusan kelas XII lintas jurusan (`PPLG` & `TBS`) ke status Alumni.
*   **Kesiswaan, Disiplin & Tindak Lanjut BK**: Pencatatan kategori dan transaksi **Manajemen Prestasi**, **Manajemen Pelanggaran**, serta tindak lanjut triage **Guru BK** (`achievement_categories`, `violation_categories`, `student_point_records`, `bk_follow_ups`).

### 9.2 Pemisahan Domain dari LMS & Integrasi Presensi Gerbang

1.  **Bebas Modul Pembelajaran (LMS)**:  
    Pengelolaan berkas materi/tugas video dihindari agar database akademik tetap ringan dan fokus pada administrasi KBM resmi.
2.  **Integrasi Cerdas ke Presensi & Jurnal Mapel (**`**P1–P16**`**)**:  
    Data tap gerbang harian (`attendance_events` & `**attendance**`) berada satu database dengan `lesson_meetings` & `**journal_attendance**`, sehingga pada modul **Presensi Harian & Mapel**, guru melakukan alur 3 langkah (_Pilih Mapel → Matriks 16 Pertemuan → Validasi Pertemuan dengan 1-klik Tarik Data Tap Gerbang & Izin_) secara langsung tanpa sinkronisasi API eksternal antar database.

---

## 10\. Rancangan Database Terpisah (Data Center & Akademik Terpadu)

Perancangan detail seluruh tabel dan kolom database kini **dipecah ke dalam dua file terpisah** agar jelas pemisahan antara database pusat (`datacenter_db`) dan database operasional (`akademik_db`). Setiap tabel pada kedua dokumen tersebut disajikan lengkap menggunakan format tabel 6 kolom (**Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya**):

| Dokumen Database | Database Target | Cakupan & Isi |
| --- | --- | --- |
| **[`docs/blueprint_db_datacenter.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_datacenter.md)** | **`datacenter_db`** _(15 Tabel)_ | Identitas akun global (`users`, `person_profiles`), data induk siswa **NISN** (`students`, `student_guardians`), guru & staf **NIP** (`teachers`, `staff`), unit SMK Putra/Putri (`educational_units`), jabatan & penugasan (`positions`, `user_assignments`), SSO (`applications`, `user_sessions`), dan RBAC (`roles`, `permissions`, `role_permissions`, `user_role_assignments`). |
| **[`docs/blueprint_db_akademik.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_akademik.md)** | **`akademik_db`** _(33 Tabel, 87 FK)_ | Proyeksi identitas lokal (`people`), Akademik & Kurikulum (`academic_years`, `semesters`, `majors` PPLG/TBS, `classes`, `homeroom_assignments`, `class_students`, `subjects`, `teacher_subject_assignments`, `academic_schedules`, `teacher_unit_assignments`, `academic_calendar_events`, `class_promotions`, `student_mutations`, `graduation_batches`, `graduation_batch_students`), Absensi & Perizinan (`attendance_cards`, `attendance_devices`, `attendance_events`, `permission_types`, `attendance_permissions`, `permission_targets`, `automatic_attendance_rules`, **`attendance`**, `lesson_meetings`, **`journal_attendance`**, `attendance_rules`, `notification_logs`, `attendance_audit_logs`), serta Kesiswaan & BK (`achievement_categories`, `violation_categories`, `student_point_records`, `bk_follow_ups`). |

### Konvensi Database

*   Contoh skema menggunakan PostgreSQL.
*   Nama tabel menggunakan `snake_case`.
*   Primary key lokal menggunakan `BIGINT` auto increment (`PK`).
*   UUID digunakan sebagai identifier lintas project (`central_user_uuid`, `educational_unit_uuid`), sementara relasi lokal aktor di `akademik_db` selalu merujuk ke **`people.id`**.
*   Timestamp disimpan konsisten dalam UTC; aplikasi menampilkan waktu `Asia/Jakarta` (`WIB`).
*   Event mentah (`attendance_events`) dan audit log (`attendance_audit_logs`) tidak pernah di-soft-delete.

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
| `educational_units` (`UNIT-SMK-PA`, `UNIT-SMK-PI`) → `students`, `teachers`, `user_assignments` | 1:M |
| `users` → `user_assignments` ← `positions` | M:N (dengan periode tugas) |
| `users` ↔ `roles` ↔ `permissions` | M:N melalui `user_role_assignments` & `role_permissions` |

### 11.2 Akademik Terpadu (`akademik_db` — 33 Tabel, 87 FK Lokal)

| Relasi | Jenis |
| --- | --- |
| `academic_years` → `semesters`, `classes`, `homeroom_assignments`, `class_students`, `academic_calendar_events`, `class_promotions`, `student_mutations`, `graduation_batches`, `student_point_records`, `bk_follow_ups` | 1:M (FK lokal) |
| `majors` (`PPLG` / `TBS`) → `classes`, `subjects` | 1:M (FK lokal) |
| `classes` ↔ `people` | M:N melalui `class_students` (anggota rombel) & `homeroom_assignments` (Wali Kelas + Guru BK) |
| `people` → `teacher_unit_assignments` → `**attendance**` → `lesson_meetings` | 1:M (FK lokal penempatan unit & bukti tap gerbang guru) |
| `graduation_batches` → `graduation_batch_students` ← `people`, `classes` | 1:M (kelulusan kelas XII lintas jurusan PPLG & TBS) |
| `people` → `student_mutations` ← `classes` | 1:M (FK lokal mutasi masuk/keluar/pindah rombel) |
| `classes`, `subjects`, `semesters`, `people` → `academic_schedules` → `lesson_meetings` → `**journal_attendance**` | 1:M (FK lokal end-to-end `P1–P16`) |
| `permission_types` → `attendance_permissions` → `permission_targets` | 1:M (FK lokal master & pengajuan izin) |
| `people` → `attendance_cards`, `attendance_events`, `**attendance**`, `automatic_attendance_rules`, `notification_logs`, `attendance_audit_logs` | 1:M (FK lokal merujuk `people.id`) |
| `achievement_categories` / `violation_categories` → `student_point_records` ← `people`, `classes` | 1:M (FK lokal poin kesiswaan) |
| `people` (`student_person_id`, `counselor_person_id`) → `bk_follow_ups` → `student_point_records`, `notification_logs` | 1:M (FK lokal triage & tindak lanjut BK) |
| Integrasi ke `datacenter_db` (`people.central_user_uuid`, `educational_unit_uuid`) | Referensi UUID lintas DB via API / Sync |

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
*   `WALI_KELAS` scope kelas XII PPLG 1.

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
   └── Perbarui tabel attendance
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
          ├── attendance (tap gerbang & status harian)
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
journal_attendance + attendance_audit_logs
```

### 13.4 Alur End-to-End: Data Master → Data Transaksi → Rekapitulasi → Triage & Tindak Lanjut Guru BK

```
[1. DATA MASTER]                    [2. DATA TRANSAKSI HARIAN]
  ├── academic_years / semesters      ├── attendance_events (Tap RFID / Manual)
  ├── majors (PPLG, TBS) & classes    ├── attendance_permissions (Sakit/Izin/Tugas)
  ├── people (NISN/NIP) & cards       ├── lesson_meetings & attendances (P1–P16)
  ├── homeroom_assignments (Wali/BK)  └── student_point_records (Prestasi/Pelanggaran)
  └── permission_types & rules                      │
                 │                                  ▼
                 └───────────────► [3. AGREGASI REKAPITULASI]
                                     ├── attendance (H/T/I/S/A Siswa, Guru & Staf)
                                     ├── journal_attendance (Rekap KBM P1–P16)
                                     └── Rekap per Jurusan (PPLG Pa/Pi, TBS Pi)
                                                    │
                                                    ▼
                                   [4. TRIAGE & TINDAK LANJUT GURU BK]
                                     ├── CRITICAL (Alpa >= 3) / WARNING (Telat >= 5)
                                     ├── bk_follow_ups (Panggilan Wali / Konseling)
                                     ├── Eskalasi opsional -> student_point_records
                                     └── Notif WA Wali -> notification_logs
```

**Penjelasan Logika Tiap Tahap:**

1.  **Data Master (Fondasi Relasi & Kebijakan):**
    *   Tahun ajaran & semester aktif (`2026/2027 • Ganjil`) mengunci seluruh agenda kalender (`PKL`, `EXAM`, `HOLIDAY`), plotting wali kelas & konselor BK (`homeroom_assignments`), daftar jurusan (`PPLG` Putra/Putri & `TBS` Putri), jadwal mapel (`academic_schedules`), aturan penempatan unit guru (`teacher_unit_assignments`), aturan jam tap gerbang (`attendance_rules`), piket otomatis (`automatic_attendance_rules`), serta master kategori izin (`permission_types`).
2.  **Data Transaksi Harian (Input & Validasi Real-Time):**
    *   **Tap Gerbang RFID:** Terminal terautentikasi mengirim `UID + event_uuid`. Backend mengecek anti-duplikasi (`debounce_seconds`), status kartu aktif (`attendance_cards`), dan rentang jam (`min_check_in`, `on_time_end`, `max_check_in`) untuk menentukan `VALID/ON_TIME` atau `LATE` serta menulis rekap harian di tabel `**attendance**`. Input piket manual diperbolehkan dengan `source = 'MANUAL'` (`card_id = NULL`).
    *   **Perizinan:** Pengajuan berdasarkan master `permission_types`. Hanya status `APPROVED` yang mengisi `permission_id` pada `**attendance**` sehingga siswa tidak tercatat Alpa dan langsung terbaca saat guru menarik absensi ke `**journal_attendance**`.
    *   **Absensi Jurnal Mapel (**`**P1–P16**`**) & Poin Kesiswaan:** Guru wajib tap gerbang sesuai unit tugasnya sebelum membuka jurnal pertemuan (`teacher_attendance_id -> attendance.id`), menarik rekomendasi status harian 1-klik ke `**journal_attendance**`, dan mencatat poin prestasi/pelanggaran (`student_point_records`).
3.  **Rekapitulasi & Ekspor Rapi (**`**RekapBk.jsx**`**,** `**DataTable.jsx**`**,** `**MapelShow.jsx**`**):**
    *   Sistem menghimpun akumulasi `Hadir (H)`, `Terlambat (T)`, `Izin (I)`, `Sakit (S)`, `Alpa (A)`, `Alpa Berturut-turut (consecutive_alpha)`, serta `% Kepatuhan Guru & Staf` pada periode berjalan (`T.A. 2026/2027 • Semester Ganjil`, `Desember 2026`, `November 2026`).
    *   Seluruh halaman rekap menyediakan ekspor **Excel (**`**.xls**`**)** berwarna hijau, **PDF (A4 Landscape)** berwarna merah, dan **CSV** berwarna biru melalui utilitas terpusat (`tableExport.js` & `bkExport.js`) lengkap dengan Kop Surat resmi dan blok pengesahan tanda tangan.
4.  **Triage & Tindak Lanjut Guru BK (**`**bk_follow_ups**`**):**
    *   **Aturan Prioritas Risiko:** `CRITICAL` (_Perlu Panggilan BK_) otomatis menyala jika `Alpa >= 3 hari`, `WARNING` (_Pantauan Wali & BK_) jika keterlambatan berulang (`Telat >= 5 kali`) atau frekuensi sakit berkala, dan `SAFE` bila terkendali.
    *   Saat Guru BK menyimpan tindakan (**Panggilan Orang Tua/Wali**, **Konseling Individu**, **Home Visit**, **Kontrak Belajar**, atau **Koordinasi UKS**), data masuk ke `bk_follow_ups`, dapat langsung dieskalasikan ke `student_point_records`, dan memicu notifikasi WhatsApp ke `guardian_phone` lewat `notification_logs`.

### 13.5 Arsitektur Cronjob / Laravel Scheduler (Tahap Produksi Backend)

> **Catatan implementasi saat ini:** Karena prototipe antarmuka berjalan dengan **Pure React Redux State**, scheduler pada `routes/console.php` masih menggunakan konfigurasi default Laravel dan belum menjalankan job otomatis di PHP. Saat dihubungkan ke backend Laravel + PostgreSQL, 6 scheduler berikut mengotomatiskan seluruh siklus di atas:

| Jadwal Eksekusi (WIB) | Nama Scheduler / Job | Fungsi & Logika Otomatis |
| --- | --- | --- |
| `**00:05**` **Harian** | `GenerateDailyAttendanceSlots` | Membaca `academic_calendar_events` (libur/PKL), mengaktifkan `automatic_attendance_rules` piket hari berjalan, serta menandai pengecualian dari `attendance_permissions` berstatus `APPROVED`. |
| `**07:35**` **Harian** _(lewat_ `_max_check_in_`_)_ | `CloseMorningGateAndFlagLate` | Memfinalisasi tap masuk antara `on_time_end` (`07:00`) s.d. `max_check_in` (`07:30`) sebagai `LATE` pada tabel `attendance` dan memasukkan pesan keterlambatan ke `notification_logs`. |
| `**08:30**` **Cutoff Pagi** | `AutoMarkAbsentStudents` | Memeriksa siswa aktif yang belum tap gerbang, tidak libur/PKL, tidak piket otomatis, dan tidak punya izin `APPROVED` → mencatat status `ABSENT` pada `**attendance**` + mengirim notifikasi WA wali murid. |
| `**17:45**` **Sore** _(lewat_ `_max_check_out_`_)_ | `AuditUnclosedCheckOutAndTeachers` | Memeriksa civitas yang belum tap pulang (`last_check_out_at IS NULL`) serta mencocokkan kehadiran guru (`attendance` dengan `teacher_unit_assignment_id`) terhadap realisasi jurnal `lesson_meetings`. |
| `**22:00**` **Harian Malam** | `RecalculateBkRiskAndConsecutiveAlpha` | Menghitung ulang akumulasi `H/T/I/S/A`, `consecutive_alpha`, dan persentase hadir per siswa/rombel untuk menentukan prioritas `CRITICAL` / `WARNING` Guru BK keesokan harinya. |
| **Setiap** `**1–5 Menit**` | `DispatchQueuedNotificationsAndGateHealth` | Memproses antrean pesan WhatsApp (`notification_logs`) dengan mekanisme retry serta memantau `last_seen_at` pada `attendance_devices` untuk peringatan terminal gate offline. |

---

## 14\. API Antarproject (`Data Center` ↔ `Akademik Terpadu`)

Contoh endpoint konseptual integrasi antara `Data Center` (`datacenter_db`) dan `Akademik Terpadu` (`akademik_db`). Nama dan format final dapat disesuaikan saat implementasi.

### 14.1 API Data Center (`datacenter_db`)

*   `GET /api/v1/me` — profil user terautentikasi + ringkasan role & penugasan aktif
*   `GET /api/v1/educational-units` — daftar unit pendidikan aktif (`UNIT-SMK-PA`, `UNIT-SMK-PI`)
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

API yang mengekspos data pribadi wajib memeriksa autentikasi, permission, scope unit SMK (`UNIT-SMK-PA`/`UNIT-SMK-PI`), dan tujuan akses.

---

## 15\. Efisiensi, Performa, Keamanan, dan Standar Frontend

### 15.1 Strategi performa

*   Simpan event RFID sebagai log mentah (`attendance_events`) dan rekap harian (`attendance`) sebagai data baca cepat.
*   Jangan membuat baris `journal_attendance` untuk setiap mata pelajaran saat siswa tap gerbang. Buat baris jurnal pertemuan hanya ketika guru membuka/memvalidasi pertemuan `P1–P16`.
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
*   `journal_attendance(lesson_meeting_id, person_id)` UNIQUE.
*   `attendance_cards(uid)` UNIQUE.
*   `attendance_events(event_uuid)` UNIQUE, `(person_id, event_time)`, `(device_id, event_time)`.
*   `attendance(person_id, attendance_date, educational_unit_uuid)` UNIQUE, `(teacher_unit_assignment_id, attendance_date)`.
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
*   Perubahan role, scope unit SMK (`UNIT-SMK-PA`/`UNIT-SMK-PI`), dan permission.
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

1.  Jam masuk resmi siswa per unit SMK (`UNIT-SMK-PA`, `UNIT-SMK-PI`).
2.  Toleransi keterlambatan (menit) dan aturan pemotongan poin disiplin.
3.  Jam batas penentuan status `ABSENT` otomatis (cronjob cutoff pagi).
4.  Apakah tap keluar (pulang) diwajibkan untuk validasi kehadiran penuh.
5.  Mekanisme dispensasi siswa yang keluar gerbang sebelum pelajaran selesai.
6.  Apakah siswa dengan status `TUGAS_LUAR` / `LOMBA` otomatis dikecualikan dari seluruh sesi mapel pada rentang jam tersebut.
7.  Wewenang persetujuan izin bertingkat (Wali Kelas vs BK vs Kesiswaan vs Kepala Unit).
8.  Apakah izin dapat diajukan/disetujui secara retroaktif.
9.  Kewajiban tap guru per penugasan unit SMK (misal guru mengajar di **Unit SMK Putra** pagi dan **Unit SMK Putri** siang).
10.  Penanganan fallback saat perangkat RFID rusak atau jaringan lokal terputus.
11.  Batas waktu revisi absensi pertemuan `P1–P16` setelah difinalisasi guru.

---

## 17\. Tahapan Implementasi yang Direkomendasikan

### Fase 1 — Fondasi Data Center (`datacenter_db`)

*   Menyiapkan project & database `datacenter_db`.
*   Master unit SMK (`educational_units`: `UNIT-SMK-PA`, `UNIT-SMK-PI`), jabatan (`positions`), dan penugasan (`user_assignments`).
*   Identitas civitas terpusat (`users`, `person_profiles`, `students`, `student_guardians`, `teachers`, `staff`).
*   SSO/OAuth 2.0 + OIDC, registrasi aplikasi (`applications`), dan struktur RBAC (`roles`, `permissions`, `user_role_assignments`).

### Fase 2 — Inti Akademik Terpadu & Sinkronisasi (`akademik_db`)

*   Menyiapkan project & database `akademik_db`.
*   Sinkronisasi proyeksi civitas lokal (`people`) dengan `central_user_uuid` + `educational_unit_uuid`.
*   Master tahun ajaran, semester aktif, jurusan, rombel (`classes`), penempatan siswa (`class_students`), mapel, dan jadwal pelajaran.

### Fase 3 — Gerbang RFID & Perizinan Terintegrasi (`akademik_db`)

*   Manajemen kartu RFID (`attendance_cards`) dan perangkat reader per unit (`attendance_devices`).
*   Endpoint tap event (`attendance_events`), serta rekap kehadiran harian terpadu siswa, guru & staf (`attendance`).
*   Modul perizinan (`attendance_permissions` & `permission_types`), target pengecualian (`permission_targets`), serta aturan otomatis (`automatic_attendance_rules`).

### Fase 4 — Jurnal Mapel (`P1–P16`), Kesiswaan & Promosi (`akademik_db`)

*   Pembentukan pertemuan mapel `P1–P16` (`lesson_meetings`) dan tarik data tap gerbang 1-klik ke `**journal_attendance**`.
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

1.  Sistem ini ditujukan untuk operasional **SMK Putra (**`**UNIT-SMK-PA**`**) dan SMK Putri (**`**UNIT-SMK-PI**`**)** dengan jurusan **PPLG (Putra & Putri)** dan **TBS (Putri)**, sehingga entitas `campuses` dihapus dan digantikan oleh `educational_units`.
2.  Arsitektur dikonsolidasikan menjadi **2 database / 2 project**: **Data Center (**`**datacenter_db**`**)** dan **Akademik Terpadu (**`**akademik_db**` **\= Akademik + Absensi RFID + Kesiswaan)**.
3.  `Data Center` menjadi _Single Source of Truth_ untuk identitas civitas (`users`, `students`, `teachers`, `staff`), master `educational_units`, SSO, dan hak akses dasar.
4.  Penggabungan Akademik, Absensi RFID, dan Kesiswaan di dalam `akademik_db` memungkinkan jadwal, roster kelas, pertemuan mapel `P1–P16`, rekap tap gerbang, izin siswa, dan poin pelanggaran/prestasi terhubung langsung dengan **Foreign Key SQL lokal** tanpa join lintas jaringan.
5.  Sistem tetap bebas modul ajar (LMS) agar fokus pada tata kelola kurikulum, penjadwalan, kehadiran nyata, dan pembinaan siswa.
6.  Integrasi antara `datacenter_db` dan `akademik_db` menggunakan UUID (`central_user_uuid`, `educational_unit_uuid`, `assignment_uuid`), API terotorisasi, dan sinkronisasi proyeksi `people`.
7.  Event RFID mentah (`attendance_events`) selalu disimpan terpisah dari rekap harian (`attendance`) demi audit dan perhitungan ulang.

---

## 20\. Artefak Diagram & Rancangan Database Terpisah

Rancangan detail kolom database dan visual ERD tersedia pada berkas-berkas terpisah berikut:

1.  **Dokumen Rancangan Tabel Database Data Center (`datacenter_db` — 15 Tabel):**
    *   File: [`docs/blueprint_db_datacenter.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_datacenter.md)
    *   Berisi seluruh rincian 15 tabel `datacenter_db` dalam format tabel 6 kolom lengkap (**Nama Kolom, Tipe Data, PK, FK, Nullable/Constraint, serta Penjelasan & Contoh Data Nantinya**).
2.  **Dokumen Rancangan Tabel Database Akademik Terpadu (`akademik_db` — 33 Tabel, 87 FK):**
    *   File: [`docs/blueprint_db_akademik.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_akademik.md)
    *   Berisi seluruh rincian 33 tabel `akademik_db` (mencakup **`attendance`** dan **`journal_attendance`**, **`permission_types`**, **`bk_follow_ups`**, dll.) dalam format tabel 6 kolom lengkap beserta penjelasan data nantinya.
3.  **Kode DBML Khusus `akademik_db` untuk `https://dbdiagram.io/d`:**
    *   File: [`docs/database.dbdiagram.dbml`](file:///opt/lampp/htdocs/smk-pro/docs/database.dbdiagram.dbml)
    *   **Cakupan:** Murni **33 tabel** dan **87 relasi FK** pada `akademik_db` (tanpa mencampur tabel Data Center). Buka [https://dbdiagram.io/d](https://dbdiagram.io/d), lalu tempelkan seluruh isi file ini.
4.  **Diagram ERD Aplikasi draw.io / diagrams.net:**
    *   File: [`docs/database-erd-smk-pro.drawio`](file:///opt/lampp/htdocs/smk-pro/docs/database-erd-smk-pro.drawio)
    *   Menampilkan visualisasi menyeluruh 2 database terpisah (`datacenter_db` dan `akademik_db`) beserta penghubung UUID lintas project.

---

## 21\. Catatan Penutup

Blueprint Versi 3.2 memecah spesifikasi database secara modular antara [`docs/blueprint_db_datacenter.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_datacenter.md) dan [`docs/blueprint_db_akademik.md`](file:///opt/lampp/htdocs/smk-pro/docs/blueprint_db_akademik.md), khusus melayani **Unit SMK Putra & Unit SMK Putri** dengan jurusan **PPLG (Putra & Putri)** dan **TBS (Putri)**, identitas **NISN & NIP**, **Manajemen Perizinan**, serta **Rekap Presensi Terpadu & Triage Guru BK** lengkap beserta rancangan Cronjob produksi.