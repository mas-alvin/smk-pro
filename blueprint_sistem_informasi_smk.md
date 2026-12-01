# BLUEPRINT SISTEM INFORMASI TERINTEGRASI LEMBAGA SMK (E-AL-MUJTAMA' PRO)

## Arsitektur, Modul, SSO, RBAC, Absensi RFID, Akademik & Kurikulum, Kesiswaan, Keamanan React, dan Rancangan Database

**Versi dokumen:** 2.0  
**Tanggal:** 2 Desember 2026  
**Status:** Blueprint Teraktualisasi — selaras implementasi Inertia + React + Redux State Murni, Standar Keamanan (`SECURITY.md`), dan Rancangan ERD (`docs/database-erd-smk-pro.drawio`)

---

## 1\. Ringkasan Eksekutif

Dokumen ini merupakan blueprint sistem informasi terintegrasi untuk lembaga SMK yang memiliki kemungkinan lebih dari satu lokasi/kampus, misalnya **SMK Putra** dan **SMK Putri**. Sistem dirancang sebagai beberapa project terpisah dengan database masing-masing agar tanggung jawab aplikasi jelas, data tidak tercampur, dan pertumbuhan database dapat dikelola.

Sistem utama terdiri dari:

1.  **SMK Data Center** — pusat identitas, data induk, unit/lokasi, penugasan, SSO, dan registrasi aplikasi.
2.  **SMK Attendance** — absensi gerbang RFID, perangkat, event masuk/keluar, rekap harian, absensi guru per penugasan, dan perizinan yang berpengaruh pada absensi. Seluruh urusan kehadiran fisik civitas terpusat di sini.
3.  **SMK Akademik** — tahun ajaran, semester, kelas/rombel, penempatan siswa per kelas, kurikulum/mata pelajaran, guru pengampu, jadwal pelajaran mingguan, dan kalender akademik. Sistem Akademik TIDAK mengelola modul/materi ajar (LMS) dan TIDAK menyimpan transaksi absensi harian maupun per sesi. Seluruh absensi fisik terpusat di SMK Attendance. Data kehadiran hanya ditarik secara agregat (ringkasan) saat dibutuhkan untuk keperluan rapor/evaluasi.

Ketiga aplikasi memiliki database terpisah. Integrasi dilakukan melalui API, SSO, UUID, webhook, dan queue. Tidak dibuat foreign key SQL lintas database. Aplikasi menyimpan UUID referensi dari sistem pemilik data.

Sistem akses mendukung satu akun dengan banyak role. Role dapat berbeda menurut aplikasi, lokasi, unit pendidikan, kelas, atau periode penugasan. Setiap role memiliki kumpulan permission. Contohnya, satu guru dapat memiliki role Guru BK sekaligus Wali Kelas, dengan hak akses yang berbeda.

Sistem perizinan mendukung izin siswa, sakit, tugas/piket luar sekolah, kegiatan resmi, dan pengecualian lain yang disetujui. Izin yang disetujui dan memiliki jadwal dapat memengaruhi evaluasi absensi otomatis. Sistem **tidak membuat event tap RFID palsu**; sistem mencatat pengecualian resmi dan alasan mengapa siswa tidak dianggap terlambat/tidak hadir pada periode tersebut.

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

*   Data Center dan identitas pengguna.
*   Data siswa, guru, staf, lokasi, unit pendidikan, dan penugasan.
*   SSO antar aplikasi.
*   Role dan permission dasar.
*   Sinkronisasi data ke Attendance dan Akademik.
*   Perangkat RFID per lokasi.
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

## 4\. Arsitektur Project dan Database Terpisah

```
                         ┌───────────────────────────┐
                         │       SMK DATA CENTER     │
                         │      smk_datacenter_db    │
                         │                           │
                         │ Identity, SSO, Master Data│
                         │ Assignment, App Registry  │
                         └─────────────┬─────────────┘
                                       │
                           API / SSO / UUID / Events
                   ┌───────────────────┴───────────────────┐
                   │                                       │
        ┌──────────▼──────────┐                 ┌──────────▼──────────┐
        │   SMK ATTENDANCE    │                 │    SMK AKADEMIK     │
        │ smk_attendance_db   │                 │  smk_akademik_db    │
        │                     │                 │                     │
        │ RFID, Gate Events   │                 │ Classes, Schedules  │
        │ Daily Attendance    │                 │ Subjects, Journals  │
        │ Permission Effects  │                 │ Lesson Attendance   │
        └─────────────────────┘                 └─────────────────────┘
```

### 4.1 Project 1 — SMK Data Center

**Tanggung jawab:** sumber data induk lembaga dan pusat autentikasi.

Data yang dimiliki:

*   Akun pengguna dan identitas.
*   Profil siswa, guru, dan staf.
*   Lokasi/kampus Putra dan Putri.
*   Unit pendidikan.
*   Jabatan/posisi.
*   Penugasan seseorang pada unit/lokasi.
*   Registrasi aplikasi yang terintegrasi.
*   SSO dan sesi autentikasi.
*   Role/permission global yang memang berlaku lintas aplikasi, jika diperlukan.

Data yang tidak perlu disimpan di sini:

*   Setiap event tap RFID.
*   Rekap harian absensi gerbang.
*   Jurnal mengajar.
*   Absensi siswa per mata pelajaran.
*   Detail operasional izin yang menjadi domain Attendance, kecuali ringkasan atau referensi yang memang diperlukan lintas aplikasi.

### 4.2 Project 2 — SMK Attendance

**Tanggung jawab:** aktivitas kehadiran fisik dan evaluasi absensi gerbang.

Data yang dimiliki:

*   Salinan/proyeksi identitas orang dari Data Center.
*   Kartu RFID dan UID.
*   Perangkat RFID.
*   Riwayat event tap masuk/keluar.
*   Rekap absensi harian siswa.
*   Rekap absensi guru per penugasan.
*   Pengajuan dan persetujuan izin yang memengaruhi absensi, atau referensi izin dari modul terpusat jika kelak dipisahkan.
*   Aturan keterlambatan dan cutoff.
*   Audit perubahan absensi.

### 4.3 Project 3 — SMK Akademik & Kurikulum

**Tanggung jawab:** administrasi kurikulum, tahun ajaran, kompetensi keahlian (jurusan), rombel, penempatan siswa, mata pelajaran, penjadwalan, serta kenaikan kelas & kelulusan.

Data yang dimiliki:

*   Tahun ajaran dan semester (`academic_years`, `semesters`) dengan aktivasi atomik periode berjalan.
*   Kompetensi keahlian / jurusan (`majors`) beserta ketua program keahlian (Kaprog), akreditasi, dan daya tampung.
*   Kelas dan rombongan belajar (`classes`) per jurusan & kampus Putra/Putri.
*   Keanggotaan/penempatan siswa di kelas (`class_students`).
*   Struktur kurikulum dan mata pelajaran (`subjects`).
*   Penugasan guru pengampu mata pelajaran (`teacher_subject_assignments`).
*   Jadwal pelajaran mingguan (`academic_schedules`) dengan deteksi bentrok guru/ruang.
*   Kalender akademik (`academic_calendar_events`) dengan cakupan target per jurusan, tingkat, rombel, atau seluruh sekolah.
*   Kenaikan kelas massal (`class_promotions`) dan penetapan kelulusan/alumni (`graduation_batches`).

Data yang TIDAK disimpan di sini:

*   File modul pembelajaran / materi ajar / tugas siswa (karena bukan LMS).
*   Log kehadiran mentah gerbang RFID (dikelola di SMK Attendance).

### 4.4 Project 4 — SMK Kesiswaan & Disiplin (`smk_kesiswaan_db`)

**Tanggung jawab:** pengelolaan kedisiplinan, penghargaan prestasi, pelanggaran tata tertib berbasis poin, dan pembinaan siswa oleh Guru BK & Waka Kesiswaan (terpisah antara **Manajemen Prestasi** dan **Manajemen Pelanggaran**).

Data yang dimiliki:

*   Katalog kategori & bobot poin prestasi (`achievement_categories`).
*   Katalog kategori, tingkat keparahan, dan bobot pengurangan poin pelanggaran (`violation_categories`).
*   Log catatan prestasi & pelanggaran siswa (`student_point_records`), klasemen peringkat poin prestasi, serta akumulasi poin pelanggaran dengan eskalasi pembinaan (SP1 / SP2 / Pemanggilan Wali).
*   *(Catatan modul: Pada antarmuka SMK Pro v2.0, pengelolaan Asrama tidak dijadikan menu operasional utama di Kesiswaan; fokus Kesiswaan diarahkan pada **E-Perizinan**, **Manajemen Prestasi**, dan **Manajemen Pelanggaran**).*

### 4.5 Arsitektur Frontend & State Management Saat Ini (Hybrid React + Pure Redux State)

Pada tahap implementasi prototipe/antarmuka terpadu (`smk-pro`), seluruh penyajian antarmuka dibangun sebagai hybrid monolith Laravel 13 + Inertia.js + React 19 dengan prinsip berikut:

1.  **Pure React State Management (`resources/js/store/slices/*`)**: Seluruh dataset operasional dikelola murni pada sisi React Redux Toolkit (`civitasSlice`, `academicSlice`, `attendanceSlice`, `kesiswaanSlice`, `settingsSlice`, `authSlice`, `uiSlice`), tanpa menanamkan data mock di dalam PHP Controller (`routes/web.php` memetakan rute langsung ke komponen Inertia via `Route::inertia`).
2.  **Komponen UI Terstandar (`resources/js/components/ui/*`)**: Menggunakan `@tanstack/react-table` (`DataTable`), `@tanstack/charts` (Mean Reducer Bars & Donut with Text), Chrome-style `<Tabs>` menyatu di dalam card, `react-toastify` (*white card + colored border*), dan `lucide-react`.
3.  **Standar Keamanan Frontend (`SECURITY.md` & `resources/js/utils/security.js`)**: Menerapkan `useActionLock()` anti-race condition / double-submit, `sanitizeCsvCell()` anti CSV Formula Injection (CWE-1236), `validateImageFile()` anti SVG XSS pada unggah foto, serta `sanitizeText`, `sanitizeCode`, dan `clampNumber`.

### 4.6 Pemisahan database bukan berarti harus memakai banyak server

Pada tahap produksi nanti, keempat database (`smk_datacenter_db`, `smk_attendance_db`, `smk_akademik_db`, dan `smk_kesiswaan_db`) boleh berada di satu server PostgreSQL yang sama, tetap sebagai database terpisah dengan kredensial akses masing-masing.

---

## 5\. Identitas, SSO, dan Sinkronisasi

### 5.1 Identitas tunggal

Setiap orang memiliki satu identitas global di Data Center, misalnya `user_uuid`.

Contoh:

*   Guru A memiliki satu akun.
*   Guru A bertugas sebagai guru mata pelajaran.
*   Guru A juga menjadi Guru BK.
*   Guru A juga menjadi Wali Kelas.
*   Guru A mungkin memiliki penugasan di lokasi Putra dan Putri.

Akun tetap satu. Penugasan dan role dapat lebih dari satu.

### 5.2 Alur SSO

1.  Pengguna membuka SMK Attendance atau SMK Akademik.
2.  Aplikasi mengarahkan pengguna ke SMK Data Center untuk login jika belum memiliki sesi.
3.  Data Center memverifikasi kredensial.
4.  Data Center mengembalikan authorization code/token sesuai mekanisme SSO yang dipilih.
5.  Aplikasi memvalidasi token dan mengambil identitas pengguna.
6.  Aplikasi memuat role dan permission lokal yang berlaku untuk aplikasi dan scope tersebut.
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

Data Center menjadi sumber kebenaran identitas. Attendance dan Akademik menyimpan proyeksi lokal seperlunya agar query operasional cepat dan tidak selalu memanggil Data Center.

Contoh:

*   Data Center mengirim event `student.updated`.
*   Attendance memperbarui `people`.
*   Akademik memperbarui proyeksi siswa jika data tersebut dibutuhkan.

Gunakan:

*   UUID stabil.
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
| Guru A | Guru Mata Pelajaran | Melihat jadwal sendiri, mengisi jurnal, mengonfirmasi absensi kelas yang diajar |
| Guru A | Guru BK | Melihat data konseling sesuai kewenangan, mengelola tindak lanjut BK |
| Guru A | Wali Kelas | Melihat rekap siswa di kelas wali, memantau izin dan keterlambatan |
| Guru A | Operator Attendance | Mengelola perangkat tertentu jika memang ditugaskan |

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
*   Role dapat dibatasi oleh aplikasi, lokasi, unit, kelas, dan masa berlaku.

### 6.3 Scope akses

Role tidak cukup hanya bernama `guru` atau `admin`. Sistem harus mengetahui **di mana dan pada data apa** role itu berlaku.

Contoh:

*   Wali Kelas X TKJ 1 hanya dapat mengakses siswa kelas X TKJ 1.
*   Guru mata pelajaran hanya dapat mengisi jurnal pada sesi yang menjadi tanggung jawabnya.
*   Kepala SMK Putra hanya melihat data unit/lokasi dalam kewenangannya.
*   Operator Attendance Putri hanya mengelola perangkat dan laporan lokasi Putri.

Scope yang disarankan:

*   `GLOBAL`
*   `CAMPUS`
*   `EDUCATIONAL_UNIT`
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
*   `academic.journals.create`
*   `academic.journals.submit`
*   `academic.lesson_attendance.preview`
*   `academic.lesson_attendance.finalize`
*   `users.manage`
*   `roles.manage`
*   `permissions.manage`

Jangan hanya menyembunyikan tombol di frontend. Setiap endpoint backend wajib memeriksa permission dan scope.

### 6.5 Rekomendasi penempatan role

*   Identitas akun dan autentikasi berada di Data Center.
*   Daftar aplikasi dan identitas aplikasi berada di Data Center.
*   Role-permission operasional sebaiknya dimiliki aplikasi yang menggunakannya, karena izin akses Guru BK, Wali Kelas, Operator Attendance, dan sebagainya dapat berbeda antar aplikasi.
*   Data Center dapat menyimpan penugasan organisasi seperti jabatan dan unit kerja. Aplikasi menggunakan data penugasan tersebut sebagai dasar pemberian role lokal.
*   Jika role global benar-benar dibutuhkan, definisikan secara eksplisit dan jangan menjadikan Data Center tempat semua permission operasional aplikasi.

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

## 8\. Modul SMK Attendance

### 8.1 Proses tap RFID

1.  Perangkat membaca UID kartu.
2.  Perangkat mengirim UID dan kredensial perangkat ke API Attendance.
3.  Backend memvalidasi perangkat.
4.  Backend menentukan lokasi berdasarkan perangkat terdaftar, bukan berdasarkan nilai lokasi bebas dari client.
5.  Backend mencari kartu aktif.
6.  Backend memeriksa duplikasi tap/idempotency dan aturan debounce.
7.  Backend menyimpan event mentah.
8.  Backend memperbarui rekap harian secara aman.
9.  Backend mengembalikan hasil ke perangkat.

### 8.2 Masuk dan keluar

Setiap perangkat terdaftar pada lokasi dan gerbang tertentu. Event menyimpan:

*   Orang yang melakukan tap.
*   Kartu yang digunakan.
*   Perangkat pembaca.
*   Lokasi.
*   Jenis event masuk/keluar.
*   Waktu kejadian.
*   Sumber event.

Jika perangkat hanya dapat membaca UID dan belum dapat menentukan masuk/keluar, tentukan mekanisme yang eksplisit: perangkat masuk dan keluar terpisah, tombol mode, atau konfigurasi reader. Jangan menebak arah hanya dari tap berulang tanpa aturan yang jelas.

### 8.3 Multi-lokasi Putra dan Putri untuk guru

Kehadiran guru dievaluasi per penugasan/lokasi, bukan otomatis disebarkan dari satu lokasi ke lokasi lain.

Contoh:

*   Guru B memiliki penugasan di SMK Putra dan SMK Putri.
*   Tap di gerbang Putra menjadi bukti kehadiran di Putra.
*   Tap tersebut tidak otomatis membuktikan kehadiran di Putri.
*   Jika guru menjalankan tugas resmi di Putra dan dibebaskan dari kewajiban hadir di Putri, harus ada penugasan/pengecualian yang disetujui untuk penugasan Putri.
*   Jika belum ada tap dan belum melewati batas evaluasi, status tetap `UNCONFIRMED` atau `PENDING`, bukan langsung `ABSENT`.

Jika kedua lokasi mewajibkan kehadiran fisik, bukti kehadiran harus dicatat pada masing-masing lokasi.

### 8.4 Rekap harian siswa

Rekap harian dibentuk dari event mentah dan aturan sekolah:

*   Tap pertama masuk.
*   Tap keluar terakhir atau event keluar relevan.
*   Lokasi.
*   Kalender sekolah.
*   Aturan batas waktu.
*   Izin/penugasan yang disetujui.

Rekap harian tidak menggantikan event mentah. Event mentah tetap disimpan untuk audit dan perhitungan ulang.

---

## 9\. Modul SMK Akademik & Kurikulum

### 9.1 Ruang Lingkup Manajemen Akademik

Modul SMK Akademik terfokus pada tata kelola tahun ajaran, kompetensi keahlian (jurusan), rombel, mata pelajaran, jadwal pelajaran, kalender akademik, serta kenaikan kelas & kelulusan. Sistem ini **tidak memuat modul pembelajaran/materi ajar (LMS)**.

Fitur inti SMK Akademik:

*   **Manajemen Tahun Ajaran & Semester**: Aktivasi periode akademik aktif (`Ganjil`/`Genap`) secara atomik agar seluruh kalender, rombel, dan penjadwalan merujuk satu periode aktif.
*   **Manajemen Jurusan & Kompetensi Keahlian**: Pengelolaan program keahlian (`RPL`, `TKJ`, `DKV`, `TB`, `AKL`), penetapan Ketua Program (Kaprog), akreditasi, dan daya tampung SPMB.
*   **Kelas & Rombel**: Rombongan belajar per jurusan dan jenjang pada kampus Putra dan Putri, lengkap dengan wali kelas dan kapasitas siswa.
*   **Penempatan Siswa (`class_students`)**: Mapping siswa aktif ke rombel per tahun ajaran.
*   **Struktur Mata Pelajaran**: Kelompok kurikulum (Kejuruan Produktif, Muatan Nasional, Kejuruan) beserta beban jam per minggu (`JP`).
*   **Penugasan Guru Pengampu**: Penetapan guru yang mengampu mata pelajaran pada kelas dan tahun ajaran tertentu (termasuk penugasan lintas kampus).
*   **Jadwal Pelajaran Mingguan (`academic_schedules`)**: Matriks jadwal KBM (`Matriks Penuh`, `Fokus 1 Hari`, `Tabel Rinci`) dengan deteksi bentrok guru dan ruangan.
*   **Kalender Akademik**: Tampilan kalender bulanan interaktif dan tabel agenda (`PKL`, `Ujian`, `Libur Sekolah`, `Kegiatan Sekolah`) dengan sasaran spesifik per jurusan, tingkat, rombel, atau seluruh kelas.
*   **Kenaikan Kelas & Kelulusan**: Alur promosi kelas massal (`X → XI → XII`) dan penetapan kelulusan tingkat XII ke status Alumni yang terintegrasi langsung ke *Tracer Alumni*.

### 9.2 Pemisahan Domain dari LMS & Absensi Gerbang

1.  **Bebas Modul Pembelajaran (LMS)**:
    Pengelolaan berkas materi/tugas video dihindari agar database akademik tetap ringan dan fokus pada administrasi KBM resmi.
2.  **Integrasi Cerdas ke Presensi & Jurnal Mapel**:
    Data tap gerbang harian tetap berpusat di **SMK Attendance** (`attendance_events` & `student_daily_attendances`), sedangkan pada modul **Presensi Harian & Mapel**, guru melakukan alur 3 langkah (*Pilih Mapel → Matriks 16 Pertemuan → Validasi Pertemuan dengan 1-klik Tarik Data Tap Gerbang*).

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

# BAGIAN A — DATABASE SMK DATA CENTER

Database: `smk_datacenter_db`

## A1. `users`

Akun global setiap orang.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| uuid | UUID UNIQUE | Identitas global lintas aplikasi |
| username | VARCHAR(80) UNIQUE | Nama login, jika digunakan |
| email | VARCHAR(190) UNIQUE NULL | Email login/kontak |
| password\_hash | VARCHAR(255) NULL | Hash password jika autentikasi dikelola sendiri |
| phone | VARCHAR(30) NULL | Nomor telepon |
| status | VARCHAR(20) | ACTIVE, INACTIVE, SUSPENDED |
| email\_verified\_at | TIMESTAMP NULL | Waktu verifikasi email |
| last\_login\_at | TIMESTAMP NULL | Login terakhir |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Catatan: jika identitas login eksternal digunakan, simpan referensi identity provider dan jangan menyimpan password yang tidak dikelola aplikasi.

## A2. `person_profiles`

Profil umum orang yang terkait dengan akun.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id | Akun pemilik profil |
| full\_name | VARCHAR(160) | Nama lengkap |
| gender | VARCHAR(20) NULL | Jenis kelamin jika diperlukan |
| birth\_place | VARCHAR(100) NULL | Tempat lahir |
| birth\_date | DATE NULL | Tanggal lahir |
| address | TEXT NULL | Alamat |
| photo\_path | VARCHAR(255) NULL | Lokasi file foto |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Relasi: `users` 1:M `person_profiles` secara desain dapat dibuat 1:1 dengan UNIQUE pada `user_id`, jika satu akun hanya mempunyai satu profil.

## A3. `students`

Data induk siswa. Kolom domisili/asrama dihilangkan dari tabel inti direktori sekolah dan diganti oleh penempatan zona kampus (`PUTRA`/`PUTRI`) serta tautan data wali.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id UNIQUE | Akun/identitas siswa (SSO portal) |
| student\_number | VARCHAR(50) UNIQUE | NIS siswa |
| national\_student\_number | VARCHAR(50) UNIQUE NULL | NISN siswa |
| campus\_zone | VARCHAR(20) | PUTRA, PUTRI |
| entry\_year | VARCHAR(20) | Tahun masuk |
| admission\_date | DATE NULL | Tanggal masuk |
| graduation\_date | DATE NULL | Tanggal lulus |
| student\_status | VARCHAR(20) | ACTIVE, GRADUATED, TRANSFERRED, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A3b. `student_guardians`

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

## A4. `teachers`

Data induk guru dan asatidz.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id UNIQUE | Akun guru |
| niy | VARCHAR(50) UNIQUE | Nomor Induk Yayasan |
| employee\_number | VARCHAR(50) UNIQUE NULL | NIP / NUPTK |
| homebase\_campus\_id | BIGINT FK campuses.id | Homebase Putra / Putri |
| teacher\_category | VARCHAR(60) | Produktif, Normatif/Adaptif, Asatidz, BK |
| education | VARCHAR(120) NULL | Pendidikan terakhir |
| employment\_status | VARCHAR(30) | GTY, GTT, ASN |
| cross\_campus\_allowed | BOOLEAN | Izin penugasan lintas kampus Putra/Putri |
| join\_year | VARCHAR(10) NULL | Tahun bergabung |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A5. `staff`

Data tenaga kependidikan/non-guru.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| user\_id | BIGINT FK users.id UNIQUE | Akun staf |
| employee\_number | VARCHAR(50) UNIQUE NULL | Nomor pegawai |
| staff\_status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A6. `campuses`

Lokasi/kampus sekolah.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| uuid | UUID UNIQUE | Referensi lintas aplikasi |
| code | VARCHAR(30) UNIQUE | PUTRA, PUTRI, dan sebagainya |
| name | VARCHAR(120) | Nama lokasi |
| address | TEXT NULL | Alamat |
| timezone | VARCHAR(60) | Contoh Asia/Jakarta |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A7. `educational_units`

Unit pendidikan di bawah lembaga.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| uuid | UUID UNIQUE | Referensi lintas aplikasi |
| campus\_id | BIGINT FK campuses.id | Lokasi unit |
| code | VARCHAR(30) UNIQUE | Kode unit |
| name | VARCHAR(150) | Nama unit |
| level | VARCHAR(30) | SMK, SMP, MA, dan sebagainya |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## A8. `positions`

Jabatan/posisi organisasi.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| code | VARCHAR(50) UNIQUE | Kode jabatan |
| name | VARCHAR(120) | Guru, Kepala Sekolah, Kepala Program, dan sebagainya |
| description | TEXT NULL | Deskripsi |
| status | VARCHAR(20) | ACTIVE, INACTIVE |

## A9. `user_assignments`

Penugasan seseorang pada lokasi/unit dan periode tertentu.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| uuid | UUID UNIQUE | Referensi lintas aplikasi |
| user\_id | BIGINT FK users.id | Pemilik penugasan |
| educational\_unit\_id | BIGINT FK educational\_units.id | Unit tugas |
| campus\_id | BIGINT FK campuses.id | Lokasi tugas |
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
| code | VARCHAR(50) UNIQUE | smk\_attendance, smk\_akademik |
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

# BAGIAN B — DATABASE SMK ATTENDANCE

Database: `smk_attendance_db`

## B1. `people`

Proyeksi identitas dari Data Center untuk kebutuhan absensi.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID lokal |
| central\_user\_uuid | UUID UNIQUE | UUID akun dari Data Center |
| person\_type | VARCHAR(20) | STUDENT, TEACHER, STAFF |
| full\_name | VARCHAR(160) | Nama tampilan |
| person\_number | VARCHAR(50) NULL | NIS/nomor pegawai |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| synced\_at | TIMESTAMP NULL | Sinkronisasi terakhir |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Tidak perlu menyalin semua kolom profil. Simpan hanya data yang dibutuhkan Attendance.

## B2. `attendance_cards`

Menyimpan kartu RFID. UID disimpan di tabel ini, bukan di tabel orang.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID kartu |
| person\_id | BIGINT FK people.id | Pemilik kartu |
| uid | VARCHAR(100) UNIQUE | UID RFID yang dinormalisasi |
| card\_number | VARCHAR(80) NULL | Nomor kartu yang mudah dibaca |
| status | VARCHAR(20) | ACTIVE, LOST, BLOCKED, EXPIRED |
| issued\_at | TIMESTAMP | Tanggal penerbitan |
| expired\_at | TIMESTAMP NULL | Masa berlaku |
| blocked\_at | TIMESTAMP NULL | Waktu pemblokiran |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Satu orang dapat mempunyai beberapa kartu sepanjang waktu. Pastikan maksimal satu kartu aktif jika kebijakan sekolah mengharuskannya. UID kartu bukan autentikasi kuat karena sebagian kartu RFID dapat dikloning.

## B3. `attendance_devices`

Perangkat pembaca RFID.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID perangkat |
| campus\_uuid | UUID | UUID lokasi dari Data Center |
| device\_code | VARCHAR(50) UNIQUE | Kode perangkat |
| device\_name | VARCHAR(120) | Nama perangkat |
| device\_type | VARCHAR(30) | GATE\_IN, GATE\_OUT, MULTI\_DIRECTION |
| device\_token\_hash | VARCHAR(255) | Hash token perangkat |
| location\_description | VARCHAR(180) NULL | Contoh Gerbang Utama Putra |
| last\_seen\_at | TIMESTAMP NULL | Terakhir aktif |
| status | VARCHAR(20) | ACTIVE, INACTIVE, MAINTENANCE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

`campus_uuid` adalah referensi eksternal, bukan foreign key SQL ke database Data Center.

## B4. `attendance_events`

Log mentah setiap tap RFID.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID event |
| event\_uuid | UUID UNIQUE | Idempotency/event identifier |
| person\_id | BIGINT FK people.id | Orang yang tap |
| card\_id | BIGINT FK attendance\_cards.id | Kartu yang digunakan |
| device\_id | BIGINT FK attendance\_devices.id | Perangkat pembaca |
| campus\_uuid | UUID | Lokasi perangkat saat tap |
| event\_type | VARCHAR(20) | CHECK\_IN, CHECK\_OUT |
| event\_time | TIMESTAMP | Waktu kejadian |
| source | VARCHAR(20) | RFID, MANUAL |
| validation\_status | VARCHAR(20) | VALID, REJECTED, REVIEW |
| raw\_payload | JSONB NULL | Data teknis terbatas untuk diagnosis |
| created\_at | TIMESTAMP | Waktu diterima server |

Event yang sudah valid sebaiknya immutable. Koreksi dilakukan melalui event koreksi/audit, bukan mengubah riwayat mentah secara diam-diam.

## B5. `student_daily_attendances`

Rekap absensi gerbang harian siswa.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID rekap |
| attendance\_uuid | UUID UNIQUE | Referensi ke aplikasi lain |
| student\_uuid | UUID | UUID siswa dari Data Center |
| campus\_uuid | UUID | Lokasi sekolah |
| attendance\_date | DATE | Tanggal |
| first\_check\_in\_event\_id | BIGINT FK attendance\_events.id NULL | Event masuk pertama |
| last\_check\_out\_event\_id | BIGINT FK attendance\_events.id NULL | Event keluar terakhir |
| first\_check\_in\_at | TIMESTAMP NULL | Waktu masuk pertama |
| last\_check\_out\_at | TIMESTAMP NULL | Waktu keluar terakhir |
| attendance\_status | VARCHAR(25) | PRESENT, LATE, ABSENT, SICK, LEAVE, OFFICIAL\_DUTY, UNCONFIRMED |
| verification\_status | VARCHAR(20) | PENDING, VERIFIED, REVISED |
| evaluated\_at | TIMESTAMP NULL | Waktu evaluasi |
| verified\_by\_uuid | UUID NULL | UUID petugas verifikasi |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Unique yang disarankan: `(student_uuid, campus_uuid, attendance_date)` jika satu rekap per siswa per lokasi per hari sudah sesuai aturan lembaga.

## B6. `teacher_assignment_attendances`

Rekap kehadiran guru/staf per penugasan dan hari.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID rekap |
| attendance\_uuid | UUID UNIQUE | Referensi lintas aplikasi |
| assignment\_uuid | UUID | Penugasan dari Data Center |
| user\_uuid | UUID | Identitas orang |
| campus\_uuid | UUID | Lokasi tugas |
| work\_date | DATE | Tanggal kerja |
| first\_check\_in\_event\_id | BIGINT FK attendance\_events.id NULL | Event masuk |
| last\_check\_out\_event\_id | BIGINT FK attendance\_events.id NULL | Event keluar |
| attendance\_status | VARCHAR(25) | PRESENT, LATE, ABSENT, SICK, LEAVE, OFFICIAL\_DUTY, UNCONFIRMED |
| evaluated\_at | TIMESTAMP NULL | Waktu evaluasi |
| finalized\_at | TIMESTAMP NULL | Waktu finalisasi |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Unique: `(assignment_uuid, work_date)`. Satu orang yang memiliki dua penugasan dapat mempunyai dua evaluasi yang berbeda pada tanggal yang sama.

## B7. `attendance_permissions`

Pengajuan izin/pengecualian untuk siswa, guru, atau staf.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID izin |
| permission\_uuid | UUID UNIQUE | Referensi lintas aplikasi |
| person\_uuid | UUID | Identitas orang |
| person\_type | VARCHAR(20) | STUDENT, TEACHER, STAFF |
| permission\_type | VARCHAR(30) | SICK, LEAVE, DISPENSATION, OFFICIAL\_DUTY, COMPETITION, DUTY\_OUTSIDE, dan lainnya |
| title | VARCHAR(160) | Judul izin/penugasan |
| reason | TEXT | Alasan |
| start\_at | TIMESTAMP | Mulai berlaku |
| end\_at | TIMESTAMP | Akhir berlaku |
| campus\_uuid | UUID NULL | Lokasi yang terkait, jika spesifik |
| scope\_type | VARCHAR(30) | FULL\_DAY, TIME\_RANGE, CAMPUS, ASSIGNMENT, SESSION |
| status | VARCHAR(20) | DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED |
| requested\_by\_uuid | UUID | Pembuat/pengaju |
| approved\_by\_uuid | UUID NULL | Pemberi persetujuan |
| approved\_at | TIMESTAMP NULL | Waktu persetujuan |
| attachment\_path | VARCHAR(255) NULL | Bukti/lampiran |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Untuk penugasan guru yang spesifik, tambahkan tabel penghubung ke `assignment_uuid` jika satu izin dapat terkait dengan beberapa penugasan.

## B8. `permission_targets`

Menghubungkan izin dengan lokasi, penugasan, kelas, atau sesi yang terdampak.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| permission\_id | BIGINT FK attendance\_permissions.id | Izin |
| target\_type | VARCHAR(30) | CAMPUS, ASSIGNMENT, CLASS, TEACHING\_SESSION |
| target\_uuid | UUID | UUID target dari domain pemilik |
| effect | VARCHAR(30) | EXCUSE\_GATE, EXCUSE\_ASSIGNMENT, EXCUSE\_LESSON, REPLACE\_ATTENDANCE |
| created\_at | TIMESTAMP | Dibuat |

Tabel ini memungkinkan satu izin berdampak pada beberapa target. Karena target berasal dari beberapa project, `target_uuid` tidak memakai FK lintas database.

## B9. `attendance_rules`

Aturan evaluasi absensi.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID aturan |
| campus\_uuid | UUID NULL | Lokasi khusus; NULL berarti aturan default |
| person\_type | VARCHAR(20) | STUDENT, TEACHER, STAFF |
| rule\_code | VARCHAR(50) UNIQUE | Kode aturan |
| late\_after | TIME NULL | Batas waktu hadir normal |
| grace\_minutes | SMALLINT | Toleransi keterlambatan |
| absent\_after | TIME NULL | Waktu evaluasi absen |
| requires\_check\_out | BOOLEAN | Apakah tap keluar diwajibkan |
| effective\_from | DATE | Mulai berlaku |
| effective\_until | DATE NULL | Akhir berlaku |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Aturan perlu dapat berbeda untuk siswa, guru, lokasi, dan periode kebijakan.

## B10. `attendance_audit_logs`

Audit perubahan absensi dan izin.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID log |
| actor\_uuid | UUID | Pengguna yang melakukan tindakan |
| entity\_type | VARCHAR(50) | DAILY\_ATTENDANCE, PERMISSION, DEVICE, dan lainnya |
| entity\_uuid | UUID | ID entitas |
| action | VARCHAR(30) | CREATE, UPDATE, APPROVE, REJECT, REVISE |
| before\_data | JSONB NULL | Data sebelum perubahan |
| after\_data | JSONB NULL | Data sesudah perubahan |
| reason | TEXT NULL | Alasan |
| created\_at | TIMESTAMP | Waktu tindakan |

## B11. `lesson_meetings` & `lesson_meeting_attendances`

Mendukung alur **Absensi & Jurnal Mapel 3 Langkah** (matriks 16 pertemuan P1–P16 dan rekonsiliasi 1-klik dari tap gerbang RFID).

| Tabel / Kolom | Tipe | Keterangan |
| --- | --- | --- |
| **lesson\_meetings** | | |
| id | BIGINT PK | ID pertemuan |
| meeting\_uuid | UUID UNIQUE | Referensi pertemuan |
| schedule\_uuid | UUID | Referensi jadwal dari Akademik |
| subject\_code | VARCHAR(40) | Kode mata pelajaran |
| class\_name | VARCHAR(80) | Nama rombel |
| teacher\_uuid | UUID | Guru pengampu |
| meeting\_number | SMALLINT | Pertemuan ke 1..16 |
| meeting\_date | DATE | Tanggal pelaksanaan |
| journal\_topic | TEXT | Materi pembelajaran / jurnal KBM |
| status | VARCHAR(20) | DRAFT, FINALIZED |
| **lesson\_meeting\_attendances** | | |
| id | BIGINT PK | ID baris absensi pertemuan |
| lesson\_meeting\_id | BIGINT FK lesson\_meetings.id | Pertemuan mapel terkait |
| student\_uuid | UUID | Siswa peserta kelas |
| recommended\_status | VARCHAR(25) | Rekomendasi otomatis dari tap gerbang / izin |
| final\_status | VARCHAR(25) | Status akhir (PRESENT, LATE, SICK, EXCUSED, ABSENT) |
| is\_overridden | BOOLEAN | Penanda override manual oleh guru |
| override\_reason | TEXT NULL | Alasan penyesuaian manual |

## B12. `automatic_attendance_rules` & `notification_logs`

*   `automatic_attendance_rules`: mengatur jadwal piket otomatis siswa (`id`, `student_uuid`, `activity`, `days_json`, `start_date`, `end_date`, `is_forever`, `status_effect`, `active`).
*   `notification_logs`: log pengiriman pesan notifikasi kehadiran ke WhatsApp & Aplikasi Pesan Wali (`id`, `person_uuid`, `recipient_phone`, `channel`, `message_type`, `status`, `sent_at`).

---

# BAGIAN C — DATABASE SMK AKADEMIK

Database: `smk_akademik_db`

## C1. `academic_years`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| uuid | UUID UNIQUE | Referensi lintas aplikasi |
| name | VARCHAR(30) | Contoh 2026/2027 |
| start\_date | DATE | Mulai tahun ajaran |
| end\_date | DATE | Akhir tahun ajaran |
| is\_active | BOOLEAN | Tahun ajaran aktif |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## C2. `semesters`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| academic\_year\_id | BIGINT FK academic\_years.id | Tahun ajaran |
| name | VARCHAR(20) | GANJIL, GENAP |
| start\_date | DATE | Mulai |
| end\_date | DATE | Selesai |
| status | VARCHAR(20) | ACTIVE, CLOSED |

Relasi: `academic_years` 1:M `semesters`.

## C2b. `majors` (Kompetensi Keahlian / Jurusan)

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID jurusan |
| uuid | UUID UNIQUE | Referensi lintas modul |
| code | VARCHAR(20) UNIQUE | Contoh RPL, TKJ, DKV, TB, AKL |
| name | VARCHAR(150) | Nama kompetensi keahlian |
| field | VARCHAR(120) | Bidang keahlian |
| head\_teacher\_uuid | UUID NULL | Kaprog dari Data Center |
| accreditation | VARCHAR(20) | Akreditasi (A, B+, dsb.) |
| spmb\_quota | SMALLINT | Kuota daya tampung baru |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## C3. `classes`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID kelas |
| class\_uuid | UUID UNIQUE | Referensi lintas aplikasi bila dibutuhkan |
| major\_id | BIGINT FK majors.id | Kompetensi keahlian jurusan |
| campus\_uuid | UUID | Lokasi dari Data Center |
| educational\_unit\_uuid | UUID | Unit pendidikan dari Data Center |
| academic\_year\_id | BIGINT FK academic\_years.id | Tahun ajaran |
| class\_code | VARCHAR(40) | Kode kelas |
| class\_name | VARCHAR(100) | Contoh X TKJ 1 |
| grade\_level | VARCHAR(10) | X, XI, XII |
| homeroom\_teacher\_uuid | UUID NULL | UUID wali kelas dari Data Center |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## C4. `class_students`

Tabel penghubung siswa dan kelas. Ini merupakan relasi many-to-many.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| class\_id | BIGINT FK classes.id | Kelas |
| student\_uuid | UUID | Identitas siswa dari Data Center |
| start\_date | DATE | Mulai masuk kelas |
| end\_date | DATE NULL | Akhir keanggotaan |
| enrollment\_status | VARCHAR(20) | ACTIVE, MOVED, COMPLETED |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Unique/constraint dapat disusun untuk mencegah keanggotaan ganda yang tumpang tindih. Satu siswa dapat berpindah kelas dari waktu ke waktu.

## C5. `subjects`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| subject\_code | VARCHAR(40) UNIQUE | Kode mapel |
| subject\_name | VARCHAR(120) | Nama mata pelajaran |
| description | TEXT NULL | Deskripsi |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## C6. `teacher_subject_assignments`

Penghubung guru dan mata pelajaran. Relasi many-to-many.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| teacher\_uuid | UUID | Identitas guru |
| subject\_id | BIGINT FK subjects.id | Mata pelajaran |
| class\_id | BIGINT FK classes.id NULL | Kelas tertentu jika penugasan spesifik |
| academic\_year\_id | BIGINT FK academic\_years.id | Tahun ajaran |
| start\_date | DATE | Mulai berlaku |
| end\_date | DATE NULL | Akhir berlaku |
| status | VARCHAR(20) | ACTIVE, ENDED |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## C7. `academic_schedules`

Jadwal berulang pelajaran.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID jadwal |
| class\_id | BIGINT FK classes.id | Kelas |
| subject\_id | BIGINT FK subjects.id | Mata pelajaran |
| teacher\_uuid | UUID | Guru pengampu |
| academic\_year\_id | BIGINT FK academic\_years.id | Tahun ajaran |
| semester\_id | BIGINT FK semesters.id | Semester |
| day\_of\_week | SMALLINT | 1–7 sesuai konvensi yang ditetapkan |
| start\_time | TIME | Jam mulai |
| end\_time | TIME | Jam selesai |
| room\_name | VARCHAR(80) NULL | Ruang |
| effective\_from | DATE | Mulai berlaku |
| effective\_until | DATE NULL | Akhir berlaku |
| status | VARCHAR(20) | ACTIVE, INACTIVE |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

Tambahkan validasi `end_time > start_time` dan aturan bentrok jadwal guru/kelas.

## C8. `academic_calendar_events`

Kalender akademik, agenda PKL industri, ujian, libur, dan kegiatan sekolah dengan target terstruktur.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID |
| academic\_year\_id | BIGINT FK academic\_years.id | Tahun ajaran terkait |
| campus\_uuid | UUID NULL | Lokasi khusus atau NULL untuk seluruh lembaga |
| title | VARCHAR(160) | Nama kegiatan |
| event\_type | VARCHAR(30) | PKL, EXAM, HOLIDAY, EVENT |
| scope\_type | VARCHAR(20) | ALL, JURUSAN, TINGKAT, ROMBEL |
| target\_scope\_json | JSONB NULL | Daftar jurusan/tingkat/rombel sasaran |
| start\_date | DATE | Tanggal mulai |
| end\_date | DATE | Tanggal selesai |
| affects\_schedule | BOOLEAN | Apakah jadwal reguler / tap gerbang terdampak |
| description | TEXT NULL | Dampak / keterangan |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

## C9. `class_promotions` & `graduation_batches`

*   `class_promotions`: riwayat promosi kenaikan kelas massal (`id`, `academic_year_id FK`, `from_class_id FK classes.id`, `to_class_id FK classes.id`, `promoted_count`, `executed_by_uuid`, `executed_at`).
*   `graduation_batches`: penetapan kelulusan kelas XII menjadi alumni (`id`, `academic_year_id FK`, `generation_label`, `total_graduated`, `decided_by_uuid`, `graduated_at`).

---

# BAGIAN D — DATABASE SMK KESISWAAN & DISIPLIN

Database: `smk_kesiswaan_db`

## D1. `achievement_categories`

Katalog kategori & bobot poin prestasi (+).

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID kategori |
| name | VARCHAR(140) | Nama kategori prestasi |
| level | VARCHAR(60) | Sekolah, Lembaga, Kabupaten, Provinsi / Nasional |
| default\_points | SMALLINT | Bobot poin default (+) |
| description | TEXT NULL | Deskripsi kriteria |
| created\_at | TIMESTAMP | Dibuat |

## D2. `violation_categories`

Katalog kategori & bobot pengurangan poin pelanggaran (-).

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID kategori |
| name | VARCHAR(140) | Nama kategori pelanggaran |
| severity | VARCHAR(20) | Ringan, Sedang, Berat |
| default\_points | SMALLINT | Bobot pengurangan poin (-) |
| default\_sanction | TEXT NULL | Rekomendasi pembinaan standar |
| created\_at | TIMESTAMP | Dibuat |

## D3. `student_point_records`

Log catatan prestasi (+) dan pelanggaran (-) siswa yang memengaruhi peringkat poin serta ambang eskalasi pembinaan BK (SP1 >= 25 poin, SP2 >= 50 poin).

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | BIGINT PK | ID catatan |
| student\_uuid | UUID | Referensi siswa dari Data Center |
| class\_uuid | UUID NULL | Rombel saat pencatatan |
| kind | VARCHAR(20) | PRESTASI, PELANGGARAN |
| achievement\_category\_id | BIGINT FK achievement\_categories.id NULL | Kategori prestasi bila PRESTASI |
| violation\_category\_id | BIGINT FK violation\_categories.id NULL | Kategori pelanggaran bila PELANGGARAN |
| title | VARCHAR(200) | Deskripsi prestasi / kronologi pelanggaran |
| points | SMALLINT | Nilai poin |
| handler\_name | VARCHAR(140) | Guru / Pembina / Petugas pencatat |
| sanction | TEXT NULL | Tindakan pembinaan / takzir |
| status | VARCHAR(30) | Terverifikasi, Dalam Pembinaan, Selesai Dibina |
| recorded\_at | DATE | Tanggal pencatatan |
| created\_at | TIMESTAMP | Dibuat |
| updated\_at | TIMESTAMP | Diperbarui |

---

## 11\. Ringkasan Relasi Database

### 11.1 Data Center

| Relasi | Jenis |
| --- | --- |
| users → person\_profiles | 1:1 (dapat dibuat 1:M jika profil majemuk) |
| users → students | 1:0..1 |
| users → teachers | 1:0..1 |
| users → staff | 1:0..1 |
| campuses → educational\_units | 1:M |
| users → user\_assignments | 1:M |
| educational\_units → user\_assignments | 1:M |
| positions → user\_assignments | 1:M |
| users ↔ applications | M:N jika akses aplikasi dicatat melalui tabel penghubung |

### 11.2 Attendance

| Relasi | Jenis |
| --- | --- |
| people → attendance\_cards | 1:M |
| people → attendance\_events | 1:M |
| attendance\_devices → attendance\_events | 1:M |
| attendance\_cards → attendance\_events | 1:M |
| attendance\_events → student\_daily\_attendances | 1:M secara konseptual melalui event pertama/terakhir; setiap FK rekap menunjuk satu event |
| people/identitas pusat → rekap harian | 1:M berdasarkan UUID |
| attendance\_permissions → permission\_targets | 1:M |
| user/aktor → attendance\_audit\_logs | 1:M berdasarkan UUID |

### 11.3 Akademik

| Relasi | Jenis |
| --- | --- |
| academic\_years → semesters | 1:M |
| academic\_years → classes | 1:M |
| classes ↔ students | M:N melalui class\_students |
| teachers ↔ subjects | M:N melalui teacher\_subject\_assignments |
| classes → academic\_schedules | 1:M |
| subjects → academic\_schedules | 1:M |
| campuses → academic\_calendar\_events | 1:M |

### 11.4 Relasi role-permission

| Relasi | Jenis |
| --- | --- |
| users ↔ roles | M:N melalui user\_role\_assignments |
| roles ↔ permissions | M:N melalui role\_permissions |
| applications → roles | 1:M jika role dimiliki aplikasi |
| user\_role\_assignments → scope | Scope dapat berupa kolom scope\_type + scope\_uuid atau tabel scope terpisah |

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
| scope\_type | VARCHAR(30) | GLOBAL, CAMPUS, UNIT, CLASS, OWN, ASSIGNMENT |
| scope\_uuid | UUID NULL | ID scope jika dibatasi |
| valid\_from | TIMESTAMP NULL | Mulai berlaku |
| valid\_until | TIMESTAMP NULL | Berakhir |
| assigned\_by\_uuid | UUID | Pemberi role |
| status | VARCHAR(20) | ACTIVE, REVOKED, EXPIRED |
| created\_at | TIMESTAMP | Dibuat |

Unique dapat mempertimbangkan kombinasi user, role, scope, dan periode. Hindari constraint yang membuat pengguna tidak bisa memiliki role yang sama di dua lokasi berbeda.

### 12.2 Contoh

Guru A memiliki:

*   `GURU_MAPEL` scope kelas tertentu.
*   `GURU_BK` scope unit SMK Putra.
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

## 13\. Contoh Alur Otomatisasi Absensi

### 13.1 Tap masuk normal

```
RFID Reader
   │ UID + Device Credential
   ▼
Attendance API
   │ Validasi perangkat dan kartu
   ▼
attendance_events
   │
   ▼
Evaluasi aturan harian
   │
   ├── Periksa kalender
   ├── Periksa jam masuk dan toleransi
   ├── Periksa izin/penugasan disetujui
   └── Perbarui student_daily_attendances
```

### 13.2 Siswa menjalankan tugas luar sekolah

```
Petugas membuat penugasan/izin
          │
          ▼
Menentukan siswa, tanggal, jam, jenis tugas
          │
          ▼
Pejabat berwenang menyetujui
          │
          ▼
Status menjadi APPROVED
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

### 13.3 Guru mengambil absensi jurnal

```
Guru membuka sesi pelajaran
          │
          ▼
Klik "Ambil Status Kehadiran Siswa"
          │
          ▼
Backend mengambil roster + data Attendance
          │
          ├── Rekap harian / event relevan
          ├── Jadwal dan waktu sesi
          ├── Izin yang disetujui
          └── Kalender akademik
          │
          ▼
Preview status siswa di frontend
          │
          ▼
Guru memeriksa dan mengoreksi
          │
          ▼
Finalize dalam satu transaksi
          │
          ▼
lesson_attendances + audit/revision
```

---

## 14\. API Antarproject

Contoh endpoint konseptual. Nama dan format final dapat disesuaikan saat implementasi.

### 14.1 Data Center

*   `GET /api/v1/me`
*   `GET /api/v1/users/{uuid}`
*   `GET /api/v1/students/{uuid}`
*   `GET /api/v1/teachers/{uuid}`
*   `GET /api/v1/assignments?user_uuid={uuid}`
*   `GET /api/v1/campuses`
*   `GET /api/v1/educational-units`
*   `POST /oauth/token` atau endpoint OIDC sesuai provider

### 14.2 Attendance

*   `POST /api/v1/device/attendance-events`
*   `GET /api/v1/students/{uuid}/daily-attendance?date=YYYY-MM-DD`
*   `GET /api/v1/attendance/permissions`
*   `POST /api/v1/attendance/permissions`
*   `POST /api/v1/attendance/permissions/{uuid}/approve`
*   `POST /api/v1/attendance/permissions/{uuid}/reject`
*   `GET /api/v1/attendance/assignments/{uuid}/daily`

### 14.3 Akademik

*   `GET /api/v1/classes/{id}/students`
*   `GET /api/v1/schedules`
*   `POST /api/v1/teaching-sessions/{id}/attendance/preview`
*   `POST /api/v1/teaching-sessions/{id}/attendance/finalize`
*   `POST /api/v1/teaching-sessions/{id}/journals`
*   `POST /api/v1/teaching-sessions/{id}/attendance/revisions`

API yang mengekspos data pribadi harus memeriksa autentikasi, permission, scope, dan tujuan akses.

---

## 15\. Efisiensi, Performa, dan Keamanan

### 15.1 Strategi performa

*   Simpan event RFID sebagai log mentah dan rekap harian sebagai data baca cepat.
*   Jangan membuat satu baris absensi pelajaran untuk setiap mata pelajaran saat siswa tap gerbang.
*   Buat absensi per pelajaran hanya ketika guru melakukan preview/finalisasi sesuai alur.
*   Gunakan batch query untuk mengambil roster dan data absensi, hindari N+1.
*   Gunakan transaksi database untuk penyimpanan event dan finalisasi absensi.
*   Gunakan queue untuk sinkronisasi, webhook, notifikasi, laporan berat, dan pekerjaan yang tidak harus selesai pada request tap.
*   Mulai dengan database queue bila beban kecil; gunakan Redis ketika kebutuhan meningkat.
*   Arsipkan event lama berdasarkan kebijakan retensi dan kebutuhan audit, bukan menghapus tanpa aturan.

### 15.2 Index yang disarankan

Attendance:

*   `attendance_cards(uid)` UNIQUE.
*   `attendance_events(event_uuid)` UNIQUE.
*   `attendance_events(person_id, event_time)`.
*   `attendance_events(device_id, event_time)`.
*   `attendance_events(campus_uuid, event_time)`.
*   `student_daily_attendances(student_uuid, campus_uuid, attendance_date)` UNIQUE.
*   `teacher_assignment_attendances(assignment_uuid, work_date)` UNIQUE.
*   `attendance_permissions(person_uuid, start_at, end_at, status)`.
*   `permission_targets(target_type, target_uuid)`.

Akademik:

*   `class_students(class_id, student_uuid)`.
*   `academic_schedules(class_id, day_of_week, start_time)`.
*   `academic_schedules(teacher_uuid, day_of_week, start_time)`.
*   `teaching_sessions(schedule_id, session_date)`.
*   `lesson_attendances(teaching_session_id, student_uuid)` UNIQUE.

Data Center:

*   `users(uuid)` UNIQUE.
*   `students(student_number)` UNIQUE.
*   `teachers(employee_number)` UNIQUE bila nilainya tersedia.
*   `user_assignments(user_id, status, start_date, end_date)`.

### 15.3 Keamanan perangkat RFID

*   Setiap perangkat memiliki identitas/token sendiri.
*   Simpan hash token perangkat, bukan token mentah.
*   Sediakan mekanisme rotasi dan pencabutan token.
*   Lokasi ditentukan dari perangkat terdaftar.
*   Terapkan rate limit.
*   Terapkan idempotency dan debounce untuk tap berulang.
*   UID RFID bukan faktor keamanan yang kuat; untuk kebutuhan keamanan tinggi pertimbangkan kartu dengan autentikasi kriptografis.
*   Sediakan mode offline dengan antrean lokal dan sinkronisasi idempotent bila jaringan tidak stabil.

### 15.4 Audit

Audit minimal untuk:

*   Perubahan status absensi.
*   Persetujuan/penolakan izin.
*   Pembuatan dan perubahan jadwal.
*   Finalisasi dan revisi jurnal.
*   Perubahan role dan permission.
*   Aktivasi/pencabutan perangkat.
*   Perubahan data induk yang berdampak pada aplikasi.

---

## 16\. Kebijakan Bisnis yang Harus Diputuskan Lembaga

Beberapa aturan tidak boleh diasumsikan oleh developer dan perlu disahkan oleh pihak sekolah:

1.  Jam masuk resmi siswa per lokasi.
2.  Toleransi keterlambatan.
3.  Jam batas penentuan ABSENT.
4.  Apakah tap keluar wajib.
5.  Bagaimana menangani siswa yang keluar sebelum pelajaran selesai.
6.  Apakah siswa yang sedang tugas luar hanya dikecualikan dari gerbang atau juga dari sesi pelajaran tertentu.
7.  Siapa yang boleh membuat izin.
8.  Siapa yang boleh menyetujui izin untuk masing-masing jenis.
9.  Apakah izin dapat disetujui secara retroaktif.
10.  Apakah guru harus melakukan tap di setiap lokasi penugasan.
11.  Apakah satu guru dapat memiliki dua jadwal/lokasi dalam hari yang sama.
12.  Bagaimana penanganan perangkat rusak atau jaringan mati.
13.  Apakah guru dapat mengubah absensi setelah finalisasi dan siapa yang menyetujui revisi.
14.  Apakah aturan keterlambatan berbeda antar unit, lokasi, atau tingkat kelas.

---

## 17\. Tahapan Implementasi yang Direkomendasikan

### Fase 1 — Fondasi Data Center

*   Membuat project dan database Data Center.
*   Membuat identitas user, profil, siswa, guru, staf.
*   Membuat kampus, unit, posisi, dan penugasan.
*   Membuat SSO/OIDC dan registrasi aplikasi.
*   Menyediakan API identitas dan penugasan.
*   Membuat audit dasar.

### Fase 2 — Attendance inti

*   Membuat project dan database Attendance.
*   Sinkronisasi identitas.
*   Manajemen kartu RFID.
*   Manajemen perangkat per lokasi.
*   Pencatatan event masuk/keluar.
*   Rekap harian siswa.
*   Uji tap berulang, kartu tidak dikenal, perangkat tidak sah, dan jaringan terputus.

### Fase 3 — Perizinan dan absensi guru

*   Membuat jenis izin.
*   Pengajuan dan persetujuan.
*   Penugasan resmi terjadwal.
*   Mesin evaluasi pengecualian.
*   Rekap guru per penugasan dan lokasi.
*   Audit perubahan.

### Fase 4 — Akademik

*   Tahun ajaran, semester, kelas, siswa.
*   Mata pelajaran dan penugasan guru.
*   Jadwal berulang.
*   Pembentukan sesi aktual.
*   Jurnal mengajar.
*   Preview absensi dari Attendance.
*   Finalisasi absensi per sesi.

### Fase 5 — Role dan permission lanjutan

*   Role multi-role.
*   Permission per modul dan aksi.
*   Scope lokasi/unit/kelas/penugasan.
*   Pengelolaan role oleh admin berwenang.
*   Audit perubahan akses.
*   Pengujian akses lintas lokasi.

### Fase 6 — Pelaporan dan penguatan

*   Dashboard per peran.
*   Rekap bulanan dan semester.
*   Notifikasi.
*   Monitoring perangkat dan sinkronisasi.
*   Backup, restore test, observability, dan rencana pemulihan bencana.

---

## 18\. Rekomendasi Teknologi

Dengan mempertimbangkan stack yang sudah menjadi fokus pengembangan:

*   **Backend:** Laravel untuk masing-masing project.
*   **Frontend:** React + Vite atau stack frontend yang konsisten.
*   **Database:** PostgreSQL.
*   **Authentication/SSO:** OpenID Connect/OAuth 2.0 melalui solusi yang matang atau implementasi Laravel yang mengikuti standar.
*   **Queue:** Laravel Queue; database queue untuk awal, Redis ketika dibutuhkan.
*   **Cache:** Redis bila beban dan kebutuhan cache meningkat.
*   **RFID device integration:** REST API HTTPS; protokol tambahan dapat dipertimbangkan sesuai perangkat.
*   **Deployment:** aplikasi dapat berada di server yang sama pada awalnya, tetapi environment, kredensial, database, dan proses deploy tetap dipisah.

Jangan menerapkan microservices kompleks sejak hari pertama. Tiga project terpisah sudah memberi batas domain yang baik. Gunakan API yang jelas dan mulai dengan integrasi sederhana. Tambahkan message broker khusus hanya jika volume dan kebutuhan reliabilitas memang membutuhkannya.

---

## 19\. Keputusan Desain Utama

1.  Sistem ini ditujukan untuk **lembaga SMK**, bukan kampus perguruan tinggi.
2.  Project dipisahkan menjadi SMK Data Center, SMK Attendance, dan SMK Akademik.
3.  Masing-masing project memiliki database sendiri.
4.  Data Center menjadi sumber identitas dan penugasan.
5.  SSO memungkinkan satu akun digunakan di beberapa aplikasi.
6.  Satu akun dapat mempunyai banyak role.
7.  Role memiliki banyak permission; permission dapat digunakan oleh banyak role.
8.  Role dapat dibatasi oleh scope lokasi, unit, kelas, atau penugasan.
9.  Absensi guru dinilai per penugasan/lokasi; tap di satu lokasi tidak otomatis membuktikan hadir di lokasi lain.
10.  Event RFID mentah disimpan terpisah dari rekap harian.
11.  Izin yang disetujui dapat mengecualikan siswa/guru dari aturan absensi pada tanggal dan jam tertentu.
12.  Penugasan luar sekolah tidak menghasilkan event RFID palsu; sistem menyimpan status pengecualian resmi.
13.  Seluruh transaksi absensi fisik civitas terpusat di SMK Attendance; SMK Akademik bebas dari tabel absensi dan bebas modul ajar (LMS).
14.  Sistem Akademik fokus pada tata kelola tahun ajaran, rombel, kurikulum, guru pengampu, dan jadwal pelajaran; data kehadiran untuk rapor ditarik secara agregat (ringkasan) dari SMK Attendance. Siswa bolos dilaporkan via Disiplin & Takzir.

---

### 15.5 Standar Keamanan Frontend React (`SECURITY.md`)

Selain keamanan API/database, lapisan antarmuka React + Redux menerapkan standar pada `SECURITY.md` dan `resources/js/utils/security.js`:

*   **Anti-Race Condition (`useActionLock`)**: Mutex lock `runLocked()` pada setiap mutasi form dan aksi persetujuan/promosi untuk mencegah klik ganda atau transaksi tumpang tindih.
*   **CSV Formula Injection (`sanitizeCsvCell`)**: Menetralkan sel CSV ekspor yang diawali `=`, `+`, `-`, `@`, `\t`, atau `\r` (CWE-1236).
*   **Upload Foto Aman (`validateImageFile`, `isSafeImageDataUrl`)**: Hanya mengizinkan `JPEG`, `PNG`, `WEBP` maksimal 2 MB dan memblokir berkas SVG.
*   **Sanitasi Input & Allowlist (`sanitizeText`, `sanitizeCode`, `clampNumber`, `pickAllowedFields`, `isSafeHref`)**: Menghindari Prototype Pollution, URL `javascript:`, dan overflow angka.

---

## 21\. Artefak Diagram ERD (draw.io)

Rancangan lengkap Entity Relationship Diagram (ERD) keempat database terpisah (`smk_datacenter_db`, `smk_akademik_db`, `smk_attendance_db`, dan `smk_kesiswaan_db`) tersedia dalam format `.drawio` yang dapat langsung dibuka di aplikasi **draw.io** / **diagrams.net**:

*   **File Diagram ERD:** `docs/database-erd-smk-pro.drawio`

---

## 20\. Catatan Penutup

Blueprint ini merupakan rancangan konseptual awal yang cukup untuk memulai analisis sistem, ERD, desain API, dan backlog pengembangan. Sebelum implementasi produksi, lakukan validasi aturan operasional bersama pihak sekolah, terutama aturan keterlambatan, izin, tugas luar, kehadiran guru di beberapa lokasi, serta siapa yang berwenang menyetujui dan merevisi data.

Urutan pengerjaan paling aman adalah membangun **SMK Data Center terlebih dahulu**, kemudian Attendance, lalu Akademik. Dengan urutan tersebut, struktur identitas, UUID, lokasi, dan penugasan sudah stabil sebelum dipakai oleh aplikasi lain.