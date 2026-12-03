# PERANCANGAN DATABASE DATA CENTER (`datacenter_db`)

**Dokumen Induk:** [blueprint_sistem_informasi_smk.md](../blueprint_sistem_informasi_smk.md)  
**Database Engine:** PostgreSQL  
**Tanggung Jawab Utama:** Pusat kebenaran tunggal (_Single Source of Truth_) untuk identitas akun pengguna (`users`), data induk siswa (**NISN**), wali murid, guru & staf (**NIP**), unit pendidikan (**SMK Putra & Putri**), jabatan, penugasan unit, SSO/OAuth 2.0, dan RBAC Multi-Role.

> **Format Tabel Rancangan:** Setiap tabel di bawah mencantumkan secara eksplisit kolom **PK (Primary Key)**, **FK (Foreign Key & tabel referensinya)**, aturan **Nullable / Constraint**, serta **Penjelasan & Contoh Data Nantinya** di produksi.

---

## Ringkasan Daftar Tabel (`datacenter_db` — 15 Tabel)

| Kelompok | Daftar Tabel |
| --- | --- |
| **1. Identitas & Profil** | `users`, `person_profiles` |
| **2. Data Induk Civitas** | `students`, `student_guardians`, `teachers`, `staff` |
| **3. Struktur Unit & Penugasan** | `educational_units`, `positions`, `user_assignments` |
| **4. SSO & Session** | `applications`, `user_sessions` |
| **5. RBAC Multi-Role** | `roles`, `permissions`, `role_permissions`, `user_role_assignments` |

---

## 1. `users`
Menyimpan akun login global bagi seluruh civitas (Siswa, Guru, Staf, Kepala Sekolah, Admin). Identitas lintas aplikasi terhubung melalui kolom `uuid`.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key internal di dalam `datacenter_db`. Nantinya terisi urut seperti `1, 2, 3`. |
| `uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | Identitas global stabil yang disinkronkan ke `akademik_db.people.central_user_uuid`. Contoh: `'9d2f1a80-4c11-4a9b-8e21-10ab3456cd78'`. |
| `username` | `VARCHAR(80)` | `-` | `-` | `NOT NULL, UNIQUE` | Nama login portal SSO. Untuk siswa dapat memakai NISN/username, misal `'0081234567'` atau `'ahmad.fauzi'`. |
| `email` | `VARCHAR(190)` | `-` | `-` | `NULL, UNIQUE` | Email resmi institusi untuk login & reset password. Contoh: `'randi.p@almujtama.sch.id'`. |
| `password_hash` | `VARCHAR(255)` | `-` | `-` | `NULL` | Hash password terenkripsi satu arah (`Argon2id`/`Bcrypt`), tidak pernah plaintext. Boleh NULL jika login khusus SSO eksternal. |
| `phone` | `VARCHAR(30)` | `-` | `-` | `NULL` | Nomor HP/WA pemilik akun, misal `'0812-3456-7890'`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status keaktifan akun (`ACTIVE`, `INACTIVE`, `SUSPENDED`). Akun `SUSPENDED` otomatis ditolak saat login SSO. |
| `email_verified_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Stempel waktu verifikasi email akun. |
| `last_login_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu login SSO terakhir, untuk audit keamanan. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan baris data. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan terakhir data. |

---

## 2. `person_profiles`
Menyimpan data biodata personal umum 1:1 dengan `users` agar data pribadi terpisah dari data kredensial login.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key tabel profil. |
| `user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL, UNIQUE` | Menautkan tepat 1 profil ke 1 akun pada tabel `users`. |
| `full_name` | `VARCHAR(160)` | `-` | `-` | `NOT NULL` | Nama lengkap resmi civitas. Contoh: `'Randi Pangalila Putra'` atau `'Ahmad Fauzi, S.Kom., M.T.'`. |
| `gender` | `VARCHAR(10)` | `-` | `-` | `NOT NULL` | Jenis kelamin (`'L'` atau `'P'`), menentukan penempatan Unit SMK Putra/Putri. |
| `birth_place` | `VARCHAR(100)` | `-` | `-` | `NULL` | Kota/kabupaten kelahiran, contoh `'Pamekasan, Jawa Timur'`. |
| `birth_date` | `DATE` | `-` | `-` | `NULL` | Tanggal lahir resmi untuk keperluan ijazah & verifikasi, contoh `'2009-08-14'`. |
| `religion` | `VARCHAR(30)` | `-` | `-` | `NULL` | Agama resmi (`'Islam'`, `'Kristen'`, dll.). |
| `address` | `TEXT` | `-` | `-` | `NULL` | Alamat lengkap domisili civitas. |
| `photo_path` | `VARCHAR(255)` | `-` | `-` | `NULL` | Path file foto profil tervalidasi (hanya `JPG`/`PNG`/`WEBP`, tanpa SVG). Contoh: `'profiles/sis-001.jpg'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan data profil. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan terakhir biodata. |

---

## 3. `students`
Menyimpan data induk kesiswaan khusus SMK (**Unit SMK Putra** / **Unit SMK Putri**) menggunakan **NISN** sebagai nomor identitas tunggal siswa (tanpa NIS).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key data induk siswa. |
| `user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL, UNIQUE` | Menghubungkan entitas siswa dengan akun login portalnya di `users`. |
| `educational_unit_id` | `BIGINT` | `-` | `FK → educational_units.id` | `NOT NULL` | Menentukan siswa terdaftar di `UNIT-SMK-PA` (Putra) atau `UNIT-SMK-PI` (Putri). |
| `nisn` | `VARCHAR(50)` | `-` | `-` | `NOT NULL, UNIQUE` | Nomor Induk Siswa Nasional 10 digit. Nantinya terisi seperti `'0081234567'`. |
| `entry_year` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Tahun ajaran masuk pertama kali, contoh `'2024/2025'`, `'2025/2026'`, atau `'2026/2027'`. |
| `admission_date` | `DATE` | `-` | `-` | `NULL` | Tanggal resmi diterima sebagai siswa baru/mutasi masuk. |
| `graduation_date` | `DATE` | `-` | `-` | `NULL` | Terisi tanggal kelulusan apabila siswa sudah ditetapkan lulus dari kelas XII PPLG/TBS. |
| `student_status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status akademik siswa: `ACTIVE`, `GRADUATED` (Alumni), `TRANSFERRED` (Mutasi Keluar), `INACTIVE`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan data siswa. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan terakhir data siswa. |

---

## 4. `student_guardians`
Menyimpan data orang tua/wali murid per siswa (1 siswa bisa punya >1 wali) sebagai sumber kontak resmi WhatsApp notifikasi gerbang dan panggilan Guru BK.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key data wali. |
| `student_id` | `BIGINT` | `-` | `FK → students.id` | `NOT NULL` | Menghubungkan data wali ke siswa terkait pada tabel `students`. |
| `guardian_name` | `VARCHAR(160)` | `-` | `-` | `NOT NULL` | Nama lengkap wali murid, misal `'H. Abdul Karim'` atau `'Bpk. Slamet'`. |
| `relation` | `VARCHAR(50)` | `-` | `-` | `NOT NULL` | Hubungan keluarga: `'Ayah Kandung'`, `'Ibu Kandung'`, atau `'Wali'`. |
| `occupation` | `VARCHAR(100)` | `-` | `-` | `NULL` | Pekerjaan orang tua/wali, misal `'Wiraswasta'`, `'Petani'`, `'ASN'`. |
| `whatsapp_number` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Nomor WA aktif penerima notifikasi tap gerbang & panggilan BK. Contoh: `'0856-9911-2233'`. |
| `is_primary` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT false` | Penanda wali utama (`true`); nomor ini yang disinkronkan ke `akademik_db.people.guardian_phone`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan data wali. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan terakhir. |

---

## 5. `teachers`
Menyimpan data induk pendidik dan konselor BK menggunakan **NIP** (tanpa NIY dan tanpa kolom Homebase).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key data induk guru. |
| `user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL, UNIQUE` | Menghubungkan profil guru ke akun SSO pada tabel `users`. |
| `primary_unit_id` | `BIGINT` | `-` | `FK → educational_units.id` | `NOT NULL` | Penempatan unit utama guru (`UNIT-SMK-PA` atau `UNIT-SMK-PI`). |
| `employee_number` | `VARCHAR(50)` | `-` | `-` | `NOT NULL, UNIQUE` | Nomor Induk Pegawai (**NIP**) guru. Nantinya terisi seperti `'198804152015051001'`. |
| `teacher_category` | `VARCHAR(60)` | `-` | `-` | `NOT NULL` | Kategori kompetensi guru: `'Produktif PPLG'`, `'Produktif TBS'`, `'Normatif/Adaptif'`, `'Konselor BK'`. |
| `education` | `VARCHAR(120)` | `-` | `-` | `NULL` | Pendidikan terakhir pendidik, misal `'S2 Teknik Informatika (ITS)'`. |
| `employment_status` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Status kepegawaian (`'GTY'`, `'GTT'`, `'ASN'`). |
| `cross_unit_allowed` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT false` | Menandai apakah guru diperbolehkan mengajar lintas lokasi **Unit SMK Putra & Putri** (`true`/`false`). |
| `join_year` | `VARCHAR(10)` | `-` | `-` | `NULL` | Tahun mulai bertugas, contoh `'2015'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan data guru. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan data guru. |

---

## 6. `staff`
Menyimpan data induk tenaga kependidikan (TU, Operator IT/Dapodik, Teknisi Lab, Petugas UKS, Keamanan Gerbang).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key data staf. |
| `user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL, UNIQUE` | Akun SSO staf pada tabel `users`. |
| `educational_unit_id` | `BIGINT` | `-` | `FK → educational_units.id` | `NULL` | Unit kerja staf (`UNIT-SMK-PA`, `UNIT-SMK-PI`, atau `NULL` bila bertugas di kantor pusat/lintas unit). |
| `employee_number` | `VARCHAR(50)` | `-` | `-` | `NOT NULL, UNIQUE` | **NIP** / Nomor pegawai staf resmi. |
| `unit_work` | `VARCHAR(100)` | `-` | `-` | `NOT NULL` | Bagian kerja: `'Tata Usaha'`, `'IT Data Center'`, `'Operator Dapodik & RFID'`, `'Keamanan Gerbang'`. |
| `staff_status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status aktif kepegawaian (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan data staf. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan data staf. |

---

## 7. `educational_units`
Master unit operasional sekolah (**Unit SMK Putra** dan **Unit SMK Putri**), menggantikan istilah `campuses`.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key unit pendidikan. |
| `uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | Referensi unit lintas database (`educational_unit_uuid` di `akademik_db`). |
| `code` | `VARCHAR(30)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode unik unit: `'UNIT-SMK-PA'` atau `'UNIT-SMK-PI'`. |
| `name` | `VARCHAR(150)` | `-` | `-` | `NOT NULL` | Nama lengkap unit, misal `"Unit Sekolah SMK Al-Mujtama' Putra"`. |
| `level` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Jenjang pendidikan sekolah, terisi `'SMK'`. |
| `npsn` | `VARCHAR(30)` | `-` | `-` | `NULL` | Nomor Pokok Sekolah Nasional, misal `'69981234'`. |
| `gender_division` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Pembagian unit siswa: `'PUTRA'` atau `'PUTRI'`. |
| `address` | `TEXT` | `-` | `-` | `NULL` | Alamat fisik gedung unit SMK Putra/Putri. |
| `timezone` | `VARCHAR(60)` | `-` | `-` | `NOT NULL, DEFAULT 'Asia/Jakarta'` | Zona waktu lokal unit untuk validasi jam tap gerbang. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status operasional unit (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan unit. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan unit. |

---

## 8. `positions`
Master jabatan struktural dan fungsional di lingkungan sekolah.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key master jabatan. |
| `code` | `VARCHAR(50)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode baku jabatan, misal `'KEPALA_SMK'`, `'KAPROG_PPLG'`, `'GURU_BK'`, `'WALI_KELAS'`. |
| `name` | `VARCHAR(120)` | `-` | `-` | `NOT NULL` | Nama jabatan yang tampil di UI, misal `'Kepala Program Keahlian PPLG'` atau `'Guru Bimbingan Konseling'`. |
| `description` | `TEXT` | `-` | `-` | `NULL` | Uraian ringkas tugas pokok jabatan. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status keaktifan jabatan (`ACTIVE`, `INACTIVE`). |

---

## 9. `user_assignments`
Menyimpan riwayat penugasan jabatan seorang pengguna pada unit pendidikan tertentu (`UNIT-SMK-PA` / `UNIT-SMK-PI`) dalam rentang tanggal berlaku.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key penugasan. |
| `uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | Identitas unik penugasan lintas aplikasi. |
| `user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL` | Pengguna yang mendapat surat tugas/jabatan. |
| `educational_unit_id` | `BIGINT` | `-` | `FK → educational_units.id` | `NOT NULL` | Unit lokasi penugasan (`UNIT-SMK-PA` atau `UNIT-SMK-PI`). |
| `position_id` | `BIGINT` | `-` | `FK → positions.id` | `NOT NULL` | Jabatan yang diemban pada unit tersebut (`positions`). |
| `start_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal awal penugasan aktif, misal `'2026-07-13'`. |
| `end_date` | `DATE` | `-` | `-` | `NULL` | Tanggal selesai penugasan (`NULL` bila masih aktif tanpa batas akhir). |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status penugasan (`ACTIVE`, `ENDED`, `CANCELLED`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pencatatan penugasan. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan data penugasan. |

---

## 10. `applications`
Registrasi aplikasi satelit yang terintegrasi ke SSO OAuth 2.0 / OIDC Data Center.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key aplikasi SSO. |
| `uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID pengenal aplikasi terdaftar. |
| `code` | `VARCHAR(50)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode internal aplikasi, misal `'smk_akademik'`, `'smk_attendance'`, `'portal_wali'`. |
| `name` | `VARCHAR(120)` | `-` | `-` | `NOT NULL` | Nama aplikasi yang ditampilkan pada layar izin OAuth. |
| `client_id` | `VARCHAR(150)` | `-` | `-` | `NOT NULL, UNIQUE` | OAuth 2.0 Client ID aplikasi, misal `'smk-akad-core-prod-2026'`. |
| `client_secret_hash` | `VARCHAR(255)` | `-` | `-` | `NULL` | Hash rahasia OAuth client (khusus confidential client, tidak disimpan plaintext). |
| `redirect_uris` | `JSONB` | `-` | `-` | `NOT NULL` | Daftar whitelist URI callback SSO resmi, misal `["https://akademik.almujtama.sch.id/oauth/callback"]`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status aktif aplikasi (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu registrasi aplikasi. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan konfigurasi SSO. |

---

## 11. `user_sessions`
Menyimpan sesi autentikasi SSO/refresh token aktif agar pencabutan sesi (_force logout_) dapat dilakukan secara terpusat.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key catatan sesi. |
| `user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL` | Pengguna pemilik sesi aktif. |
| `session_hash` | `VARCHAR(255)` | `-` | `-` | `NOT NULL, UNIQUE` | Nilai hash token sesi/refresh token (token mentah tidak disimpan di DB). |
| `expires_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL` | Batas waktu kedaluwarsa sesi SSO. |
| `revoked_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Terisi stempel waktu bila admin/user mencabut sesi sebelum habis masa berlakunya. |
| `ip_address` | `INET` | `-` | `-` | `NULL` | Alamat IP klien saat login untuk audit keamanan. |
| `user_agent` | `TEXT` | `-` | `-` | `NULL` | Informasi browser/perangkat yang digunakan saat masuk. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu sesi pertama dibuat. |

---

## 12. `roles`
Daftar peran (_role_) RBAC lintas modul sistem.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key role. |
| `code` | `VARCHAR(80)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode role unik: `'SUPER_ADMIN'`, `'KEPALA_SMK'`, `'GURU_BK'`, `'WALI_KELAS'`, `'GURU_MAPEL'`, `'OPERATOR_RFID'`. |
| `name` | `VARCHAR(120)` | `-` | `-` | `NOT NULL` | Nama role tampil di UI RBAC, misal `'Guru Bimbingan Konseling (BK)'`. |
| `description` | `TEXT` | `-` | `-` | `NULL` | Penjelasan cakupan tanggung jawab role. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status aktif role (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

---

## 13. `permissions`
Daftar granular izin aksi pada endpoint backend & tampilan frontend.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key permission. |
| `code` | `VARCHAR(120)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode permission standar, contoh `'attendance.bk_recap.view'`, `'attendance.permissions.approve'`, `'academic.schedules.manage'`. |
| `name` | `VARCHAR(150)` | `-` | `-` | `NOT NULL` | Label izin yang mudah dibaca admin. |
| `module` | `VARCHAR(80)` | `-` | `-` | `NOT NULL` | Pengelompokan modul: `'CIVITAS'`, `'AKADEMIK'`, `'PRESENSI'`, `'KESISWAAN'`, `'BK'`. |
| `description` | `TEXT` | `-` | `-` | `NULL` | Penjelasan operasi yang diizinkan oleh kode permission ini. |

---

## 14. `role_permissions`
Tabel pivot M:N yang menghubungkan setiap `role` dengan `permission` yang dimilikinya.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key baris pivot. |
| `role_id` | `BIGINT` | `-` | `FK → roles.id` | `NOT NULL` | Role yang diberi izin (unique bersama `permission_id`). |
| `permission_id` | `BIGINT` | `-` | `FK → permissions.id` | `NOT NULL` | Permission yang diberikan ke role tersebut (`UNIQUE(role_id, permission_id)`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu hak akses diberikan. |

---

## 15. `user_role_assignments`
Menetapkan role kepada pengguna dengan batasan **scope** (Unit SMK Putra/Putri, Rombel tertentu, Penugasan, atau Global) dan masa berlaku.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key penetapan role pengguna. |
| `user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL` | Pengguna penerima role (mendukung multi-role untuk 1 orang). |
| `role_id` | `BIGINT` | `-` | `FK → roles.id` | `NOT NULL` | Role yang diberikan (`WALI_KELAS`, `GURU_BK`, dll.). |
| `scope_type` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Tingkat cakupan data: `'GLOBAL'`, `'EDUCATIONAL_UNIT'`, `'CLASS'`, `'OWN'`, `'ASSIGNMENT'`. |
| `scope_uuid` | `UUID` | `-` | `-` | `NULL` | UUID target scope (misal `educational_units.uuid` untuk Unit SMK Putra, atau `classes.class_uuid` untuk XII PPLG 1). `NULL` bila `GLOBAL`. |
| `valid_from` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu mulai berlakunya hak akses role. |
| `valid_until` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu kedaluwarsa role otomatis (`NULL` = belum dibatasi waktu). |
| `assigned_by_user_id` | `BIGINT` | `-` | `FK → users.id` | `NOT NULL` | Admin pusat yang menetapkan role. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status role (`ACTIVE`, `REVOKED`, `EXPIRED`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pemberian role dicatat. |
