# PERANCANGAN DATABASE AKADEMIK TERPADU (`akademik_db`)

**Dokumen Induk:** [blueprint\_sistem\_informasi\_smk.md](../blueprint_sistem_informasi_smk.md)  
**Kode DBML:** [database.dbdiagram.dbml](./database.dbdiagram.dbml) (39 Tabel, 102 Relasi FK)  
**Database Engine:** PostgreSQL  
**Tanggung Jawab Utama:** Menggabungkan **Akademik & Kurikulum (PPLG Putra/Putri & TBS Putri)**, **Plotting Wali Kelas & BK**, **Mutasi & Kelulusan** (`student_mutation_statuses`), **Penugasan Unit Guru**, **Kredensial Multi-Biometrik (`person_credentials`)**, **Absensi Gerbang (`attendances` dengan FK eksplisit terpisah)**, **Manajemen Perizinan Rombongan/Personal (`attendance_permissions` + `attendance_permission_persons` + `attendance_permission_statuses`)**, **Jurnal Mapel (`lesson_meetings`, `journal_attendance`)**, **Kesiswaan (`student_points` + `student_point_transactions` non-polymorphic 2 FK nullable)**, dan **Tindak Lanjut Guru BK (`bk_follow_ups`)**.

> **Aturan Kunci Relasi:**
> 
> *   File ini **tidak** mencampur tabel `datacenter_db`; referensi ke Data Center menggunakan `*_uuid`.
> *   Seluruh Foreign Key aktor lokal (`person_id`, `*_person_id`) merujuk ke `**people.id**`, **bukan** ke `users.id`.
> *   Setiap tabel memakai format lengkap: **Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya**.

---

## Ringkasan Daftar Tabel (`akademik_db` — 39 Tabel)

| Kelompok DBML | Daftar Tabel |
| --- | --- |
| **1.** `**proyeksi_identitas_lokal**` **(1)** | `people` |
| **2.** `**akademik_kurikulum_mutasi**` **(17)** | `academic_years`, `semesters`, `majors`, `classes`, `homeroom_assignments`, `class_students`, `subjects`, `teacher_subject_assignments`, `academic_schedules`, `teacher_unit_assignments`, `academic_calendar_events`, `academic_calendar_event_classes`, `class_promotions`, `student_mutations`, `student_mutation_statuses`, `graduation_batches`, `graduation_batch_students` |
| **3.** `**absensi_rfid_izin_jurnal**` **(16)** | `person_credentials`, `attendance_devices`, `attendance_events`, `permission_types`, `attendance_permissions`, `attendance_permission_persons`, `attendance_permission_statuses`, `permission_targets`, `automatic_attendance_rules`, `automatic_attendance_rule_persons`, `**attendances**`, `lesson_meetings`, `**journal_attendance**`, `attendance_rules`, `notification_logs`, `attendance_audit_logs` |
| **4.** `**kesiswaan_disiplin_bk**` **(5)** | `achievement_categories`, `violation_categories`, `**student_points**`, `**student_point_transactions**`, `bk_follow_ups` |

---

# BAGIAN 1 — PROYEKSI IDENTITAS LOKAL

## 1\. `people`

Proyeksi lokal seluruh civitas (Siswa, Guru, Staf) hasil sinkronisasi API/event dari `datacenter_db` agar seluruh transaksi akademik dan absensi memakai FK lokal berkecepatan tinggi.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key lokal civitas. Seluruh kolom `person_id` & `*_person_id` di `akademik_db` merujuk ke kolom ini. |
| `central_user_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.users.uuid` | `NOT NULL, UNIQUE` | Kunci sinkronisasi dari akun global di Data Center. |
| `educational_unit_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.educational_units.uuid` | `NOT NULL` | Unit SMK terdaftar siswa/guru (`UNIT-SMK-PA` atau `UNIT-SMK-PI`). |
| `unit_code` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Cache kode unit cepat, nantinya terisi `'UNIT-SMK-PA'` atau `'UNIT-SMK-PI'`. |
| `unit_placement` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Penempatan operasional: `'Putra'`, `'Putri'`, atau `'Lintas Unit Pa/Pi'`. |
| `person_type` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Jenis civitas: `'STUDENT'`, `'TEACHER'`, atau `'STAFF'`. |
| `full_name` | `VARCHAR(160)` | `-` | `-` | `NOT NULL` | Nama lengkap civitas, contoh `'Bagus Setiawan'` atau `'Ahmad Fauzi, S.Kom., M.T.'`. |
| `gender` | `VARCHAR(10)` | `-` | `-` | `NULL` | Jenis kelamin (`'L'` atau `'P'`). |
| `identity_number` | `VARCHAR(50)` | `-` | `-` | `NOT NULL` | Menyimpan **NISN** (jika `STUDENT`) atau **NIP** (jika `TEACHER`/`STAFF`). Tanpa NIS dan tanpa NIY. |
| `guardian_phone` | `VARCHAR(30)` | `-` | `-` | `NULL` | Salinan nomor WA wali murid untuk notifikasi cepat & panggilan BK, misal `'0856-9911-2233'`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status civitas: `'ACTIVE'`, `'GRADUATED'`, `'MUTATED'`, atau `'INACTIVE'`. |
| `synced_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu terakhir baris ini diperbarui dari Data Center. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembuatan record lokal. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pembaruan terakhir record. |

---

# BAGIAN 2 — AKADEMIK, KURIKULUM, PLOTTING WALI/BK & MUTASI/KELULUSAN

## 2\. `academic_years`

Menyimpan daftar tahun ajaran sekolah. Hanya boleh ada satu tahun ajaran aktif dalam satu waktu secara atomik.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key tahun ajaran. |
| `uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | Identitas unik eksternal tahun ajaran. |
| `name` | `VARCHAR(30)` | `-` | `-` | `NOT NULL, UNIQUE` | Label tahun ajaran, contoh sekarang `'2026/2027'`. |
| `start_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal awal tahun ajaran, misal `'2026-07-13'`. |
| `end_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal akhir tahun ajaran, misal `'2027-06-19'`. |
| `is_active` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT false` | Bernilai `true` untuk tahun ajaran berjalan (`2026/2027`); tahun lain `false`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'SCHEDULED'` | Status periode: `'ACTIVE'`, `'SCHEDULED'`, atau `'ARCHIVED'`. |
| `notes` | `TEXT` | `-` | `-` | `NULL` | Catatan internal penetapan tahun ajaran (**tidak di-SELECT** pada list tabel utama sesuai standar keamanan payload). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu data dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu data diperbarui. |

## 3\. `semesters`

Menyimpan pecahan semester (`GANJIL` dan `GENAP`) dalam setiap tahun ajaran.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key semester. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran induk (`UNIQUE(academic_year_id, name)`). |
| `name` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Nama semester: `'GANJIL'` atau `'GENAP'`. |
| `start_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal mulai KBM semester, misal `'2026-07-13'`. |
| `end_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal penutupan rapor semester, misal `'2026-12-19'`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'SCHEDULED'` | Status semester: `'ACTIVE'`, `'SCHEDULED'`, atau `'CLOSED'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 4\. `majors`

Master kompetensi keahlian aktif di SMK Al-Mujtama': `**PPLG**` **(Putra & Putri)** dan `**TBS**` **(Putri)**.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key jurusan. |
| `uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | Identitas unik jurusan. |
| `code` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode baku jurusan: `'PPLG'` atau `'TBS'`. |
| `name` | `VARCHAR(150)` | `-` | `-` | `NOT NULL` | Nama lengkap kejuruan, contoh `'Pengembangan Perangkat Lunak dan Gim'` atau `'Tata Busana'`. |
| `field` | `VARCHAR(120)` | `-` | `-` | `NULL` | Bidang keahlian, misal `'Teknologi Informasi & Rekayasa Perangkat Lunak'`. |
| `campus_scope` | `VARCHAR(40)` | `-` | `-` | `NOT NULL, DEFAULT 'Putra & Putri'` | Cakupan unit jurusan: `'Putra & Putri'` untuk PPLG, `'Putri'` untuk TBS. |
| `head_person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Menunjuk guru Kaprog penanggung jawab jurusan pada tabel `people`. |
| `accreditation` | `VARCHAR(20)` | `-` | `-` | `NULL, DEFAULT 'A'` | Peringkat akreditasi BAN-S/M jurusan (`'A'`). |
| `spmb_quota` | `SMALLINT` | `-` | `-` | `NOT NULL, DEFAULT 72` | Kuota penerimaan siswa baru per tahun untuk jurusan ini. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status jurusan (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 5\. `classes`

Menyimpan daftar rombongan belajar (rombel) per unit SMK (`Putra`/`Putri`), jurusan (`PPLG`/`TBS`), dan tahun ajaran.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key rombel. |
| `class_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID rombel untuk scope RBAC `CLASS` dan API. |
| `educational_unit_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.educational_units.uuid` | `NOT NULL` | Unit SMK pemilik kelas (`UNIT-SMK-PA` / `UNIT-SMK-PI`). |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran rombel dibuka (`UNIQUE(academic_year_id, educational_unit_uuid, class_code)`). |
| `major_id` | `BIGINT` | `-` | `FK → majors.id` | `NOT NULL` | Menautkan kelas ke jurusan `PPLG` atau `TBS`. |
| `class_code` | `VARCHAR(40)` | `-` | `-` | `NOT NULL` | Kode kelas ringkas, contoh `'XII-PPLG-1'`, `'XI-PPLG-2'`, `'X-TBS-1'`. |
| `class_name` | `VARCHAR(100)` | `-` | `-` | `NOT NULL` | Nama rombel di antarmuka, contoh `'XII PPLG 1'`, `'X TBS 1'`. |
| `grade_level` | `VARCHAR(10)` | `-` | `-` | `NOT NULL` | Tingkat kelas SMK: `'X'`, `'XI'`, atau `'XII'`. |
| `campus_unit` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Lokasi kelas: `'Putra'` atau `'Putri'`. |
| `capacity` | `SMALLINT` | `-` | `-` | `NOT NULL, DEFAULT 36` | Daya tampung maksimal kursi rombel. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status kelas (`ACTIVE`, `INACTIVE`, `ARCHIVED`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 6\. `homeroom_assignments`

Menyimpan plotting **Wali Kelas** dan **Konselor BK Pendamping** per rombel per tahun ajaran/semester.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key plotting wali kelas. |
| `assignment_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID penugasan plotting. |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel yang ditetapkan wali & konselor BK-nya. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran berlakunya SK plotting. |
| `semester_id` | `BIGINT` | `-` | `FK → semesters.id` | `NULL` | Opsional diisi jika SK berubah di tengah semester; `NULL` jika 1 tahun ajaran penuh. |
| `homeroom_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru Wali Kelas penanggung jawab rombel ini. |
| `counselor_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru BK pendamping rombel ini (dasar otomatis penugasan triage di `RekapBk`). |
| `sk_number` | `VARCHAR(100)` | `-` | `-` | `NULL` | Nomor SK penetapan wali kelas resmi, misal `'SK-WK/2026/003'`. |
| `start_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal efektif mulai menjabat. |
| `end_date` | `DATE` | `-` | `-` | `NULL` | Tanggal selesai jabatan apabila diganti di tengah periode. |
| `is_active` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT true` | Penanda plotting aktif (`true`) agar mudah mengambil wali/BK terkini. |
| `notes` | `TEXT` | `-` | `-` | `NULL` | Catatan tambahan plotting. |
| `assigned_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Admin/Waka Kurikulum yang menetapkan plotting. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 7\. `class_students`

Menyimpan daftar anggota siswa yang terdaftar di setiap rombel pada tahun ajaran terkait.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key keanggotaan kelas. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran penempatan siswa (`UNIQUE(academic_year_id, class_id, person_id)`). |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel tempat siswa belajar. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa (`person_type = 'STUDENT'`) anggota rombel tersebut. |
| `start_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal masuk rombel (awal TA atau tanggal mutasi masuk). |
| `end_date` | `DATE` | `-` | `-` | `NULL` | Tanggal keluar rombel jika pindah kelas, lulus, atau mutasi keluar. |
| `enrollment_status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status keanggotaan: `'ACTIVE'`, `'MOVED'`, `'PROMOTED'`, `'GRADUATED'`, `'MUTATED_OUT'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 8\. `subjects`

Master daftar mata pelajaran kejuruan maupun muatan nasional SMK.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key mata pelajaran. |
| `subject_code` | `VARCHAR(40)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode unik mapel, contoh `'PPLG-301'`, `'TBS-103'`, `'UMUM-01'`. |
| `subject_name` | `VARCHAR(120)` | `-` | `-` | `NOT NULL` | Nama mapel, misal `'Pemrograman Web & Perangkat Bergerak'`. |
| `major_id` | `BIGINT` | `-` | `FK → majors.id` | `NULL` | Jurusan pemilik mapel produktif; `NULL` jika mapel umum lintas jurusan. |
| `subject_type` | `VARCHAR(40)` | `-` | `-` | `NOT NULL` | Kategori mapel: `'Kejuruan Produktif'`, `'Muatan Nasional'`, `'Kejuruan'`, `'Mulok'`. |
| `weekly_hours` | `SMALLINT` | `-` | `-` | `NOT NULL, DEFAULT 4` | Beban jam pelajaran (JP) per minggu, misal `4` atau `6`. |
| `lead_person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Guru koordinator atau pengampu utama mata pelajaran ini. |
| `description` | `TEXT` | `-` | `-` | `NULL` | Deskripsi silabus ringkas (bukan modul file LMS). |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status mapel (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 9\. `teacher_subject_assignments`

Menetapkan guru pengampu untuk setiap mapel pada rombel tertentu dalam suatu tahun ajaran.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key penugasan mapel guru. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru pengampu (`UNIQUE(person_id, subject_id, class_id, academic_year_id)`). |
| `subject_id` | `BIGINT` | `-` | `FK → subjects.id` | `NOT NULL` | Mata pelajaran yang diampu. |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel sasaran (misal `XII PPLG 1`). |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran penugasan. |
| `start_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal efektif mulai mengajar. |
| `end_date` | `DATE` | `-` | `-` | `NULL` | Tanggal berakhir penugasan (`NULL` bila hingga akhir tahun ajaran). |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status penugasan (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 10\. `academic_schedules`

Menyimpan matriks jadwal pelajaran mingguan (hari, jam ke-`JP`, waktu, ruangan, dan guru pengajar).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key slot jadwal pelajaran. |
| `schedule_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID unik jadwal untuk API & auto-prefill. |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel yang dijadwalkan. |
| `subject_id` | `BIGINT` | `-` | `FK → subjects.id` | `NOT NULL` | Mapel yang diajarkan. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran jadwal. |
| `semester_id` | `BIGINT` | `-` | `FK → semesters.id` | `NOT NULL` | Semester (`GANJIL` / `GENAP`) jadwal berlaku. |
| `teacher_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru pengajar pada slot jam ini (juga dicek anti-bentrok). |
| `campus_unit` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Lokasi mengajar: `'Unit SMK Putra'` atau `'Unit SMK Putri'`. |
| `day_of_week` | `SMALLINT` | `-` | `-` | `NOT NULL` | Angka hari (`1 = Senin` s.d. `7 = Ahad`). |
| `jp_slot` | `VARCHAR(10)` | `-` | `-` | `NOT NULL` | Penanda jam ke-, misal `'JP1'`, `'JP2'`, `'JP3'`. |
| `start_time` | `TIME` | `-` | `-` | `NOT NULL` | Jam mulai slot KBM, contoh `'07:30:00'`. |
| `end_time` | `TIME` | `-` | `-` | `NOT NULL` | Jam selesai slot KBM, contoh `'09:45:00'`. |
| `room_name` | `VARCHAR(80)` | `-` | `-` | `NULL` | Ruangan/bengkel praktik, contoh `'Lab PPLG Putra 1'` atau `'Studio TBS Putri'`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status slot jadwal (`ACTIVE`, `ARCHIVED`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 11\. `teacher_unit_assignments`

Menyimpan aturan penempatan unit guru (`Unit SMK Putra`, `Unit SMK Putri`, atau `Lintas Unit Pa/Pi`) beserta referensi jadwal sesi pagi & siang (menopang halaman Penugasan Unit & tombol `Tarik Ulang Jadwal`).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key penugasan unit guru. |
| `assignment_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID unik aturan penugasan unit. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru yang diatur penempatannya (`UNIQUE(person_id, academic_year_id)`). |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran berlakunya aturan tap gerbang unit ini. |
| `unit_placement` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Lokasi wajib tap guru: `'Unit SMK Putra'`, `'Unit SMK Putri'`, `'Lintas Unit Pa/Pi'`. |
| `morning_schedule_id` | `BIGINT` | `-` | `FK → academic_schedules.id` | `NULL` | Slot jadwal mengajar sesi pagi hasil tarik otomatis jadwal. |
| `afternoon_schedule_id` | `BIGINT` | `-` | `FK → academic_schedules.id` | `NULL` | Slot jadwal mengajar sesi siang (misal beda unit Putra → Putri). |
| `notes` | `TEXT` | `-` | `-` | `NULL` | Catatan kebijakan tap, misal dispensasi transit 15 menit antar gedung. |
| `is_active` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT true` | Status aktif aturan penempatan guru. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 12\. `academic_calendar_events`

Menyimpan kalender agenda akademik (PKL/Magang, Ujian, Libur Sekolah, LKS) yang memengaruhi perhitungan hari efektif absensi (tanpa JSON agar query relasional cepat).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key agenda kalender. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran pemilik agenda kalender. |
| `educational_unit_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.educational_units.uuid` | `NULL` | `NULL` berarti berlaku untuk **Unit SMK Putra & Putri** sekaligus. |
| `title` | `VARCHAR(160)` | `-` | `-` | `NOT NULL` | Judul agenda, misal `'Praktik Kerja Lapangan (PKL) Industri PPLG'`. |
| `event_type` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Kategori agenda: `'PKL'`, `'EXAM'`, `'HOLIDAY'`, atau `'EVENT'`. |
| `scope_type` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ALL'` | Sasaran pemberlakuan: `'ALL'`, `'JURUSAN'`, `'TINGKAT'`, atau `'ROMBEL'`. |
| `major_id` | `BIGINT` | `-` | `FK → majors.id` | `NULL` | Terisi bila `scope_type = 'JURUSAN'` (misal khusus `PPLG` atau `TBS`). |
| `grade_level` | `VARCHAR(10)` | `-` | `-` | `NULL` | Terisi bila `scope_type = 'TINGKAT'` (`'X'`, `'XI'`, atau `'XII'`). |
| `start_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal awal agenda, misal `'2026-12-01'`. |
| `end_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal akhir agenda, misal `'2027-02-28'`. |
| `affects_attendance` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT false` | Jika `true`, mesin absensi membebaskan tap gerbang (libur/PKL bebas Alpa). |
| `description` | `TEXT` | `-` | `-` | `NULL` | Penjelasan dampak absensi atau detail agenda. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 13\. `academic_calendar_event_classes`

Tabel relasi spesifik target rombel kalender akademik (menggantikan `target_scope_json` agar query agenda per kelas/jurusan di web maupun app mobile cepat dan relasional).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key relasi agenda-rombel. |
| `event_id` | `BIGINT` | `-` | `FK → academic_calendar_events.id` | `NOT NULL` | Agenda kalender induk (`UNIQUE(event_id, class_id)`). |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel sasaran agenda (misal `XII PPLG 1`, `XII PPLG 2`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu target ditautkan. |

## 14\. `class_promotions`

Log audit dan riwayat eksekusi kenaikan kelas massal antar rombel (`X → XI → XII`).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key log kenaikan kelas. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran proses kenaikan kelas dijalankan. |
| `from_class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Kelas asal siswa sebelum dinaikkan (misal `X PPLG 1`). |
| `to_class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Kelas tujuan siswa setelah naik kelas (misal `XI PPLG 1`). |
| `promoted_count` | `INT` | `-` | `-` | `NOT NULL` | Jumlah siswa yang berhasil dinaikkan pada eksekusi batch tersebut. |
| `executed_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Operator/Kurikulum pelaksana kenaikan kelas. |
| `executed_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Stempel waktu proses promosi dilakukan. |

## 15\. `student_mutations`

Mencatat secara resmi perpindahan siswa: Mutasi Masuk, Mutasi Keluar, maupun pindah rombel internal (mempertahankan `verification_status` cache terkini + timeline lengkap di `student_mutation_statuses`).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key catatan mutasi. |
| `mutation_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID unik transaksi mutasi. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa yang mengalami mutasi. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran terjadinya mutasi. |
| `from_class_id` | `BIGINT` | `-` | `FK → classes.id` | `NULL` | Diisi kelas asal saat **Mutasi Keluar** atau pindah kelas (`NULL` jika pindahan baru masuk). |
| `target_class_id` | `BIGINT` | `-` | `FK → classes.id` | `NULL` | Diisi kelas tujuan penempatan saat **Mutasi Masuk** (`NULL` jika pindah keluar). |
| `mutation_type` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Jenis mutasi: `'MUTATION_IN'`, `'MUTATION_OUT'`, atau `'INTERNAL_TRANSFER'`. |
| `effective_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal resmi mulai berlakunya mutasi. |
| `external_school_name` | `VARCHAR(180)` | `-` | `-` | `NULL` | Nama sekolah asal (Mutasi Masuk) atau sekolah tujuan (Mutasi Keluar). |
| `certificate_number` | `VARCHAR(100)` | `-` | `-` | `NULL` | Nomor surat keterangan pindah / rekomendasi Dapodik resmi. |
| `reason` | `TEXT` | `-` | `-` | `NOT NULL` | Alasan pengajuan mutasi siswa. |
| `verification_status` | `VARCHAR(30)` | `-` | `-` | `NOT NULL, DEFAULT 'PENDING'` | Cache status verifikasi terkini (`'PENDING'`, `'VERIFIED'`, `'COMPLETED'`, `'REJECTED'`) agar query list cepat. |
| `recorded_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Petugas TU/Kesiswaan pencatat mutasi. |
| `approved_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Kepala Sekolah / Waka yang menyetujui mutasi. |
| `approved_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu persetujuan mutasi disahkan. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 16\. `student_mutation_statuses`

Mencatat timeline riwayat perubahan status mutasi siswa (*Hybrid Pattern*: status bergerak punya histori siapa mengubah & kapan, sementara status terkini di-cache di `student_mutations`).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key riwayat status mutasi. |
| `mutation_id` | `BIGINT` | `-` | `FK → student_mutations.id` | `NOT NULL` | Mutasi induk yang mengalami perubahan status. |
| `status` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Tahap status: `'PENDING'`, `'VERIFIED'`, `'COMPLETED'`, atau `'REJECTED'`. |
| `notes` | `TEXT` | `-` | `-` | `NULL` | Catatan verifikator atau alasan penolakan berkas mutasi. |
| `changed_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Petugas/Waka/Kepala Sekolah pelaksana transisi status. |
| `changed_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Stempel waktu tepat saat status berubah. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu record ditulis. |

## 17\. `graduation_batches`

Header penetapan kelulusan per angkatan (mendukung kelulusan gabungan lintas jurusan **PPLG & TBS**).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key batch kelulusan. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran penetapan kelulusan kelas XII. |
| `educational_unit_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.educational_units.uuid` | `NULL` | `NULL` bila batch meluluskan Unit SMK Putra & Putri sekaligus lintas jurusan. |
| `generation_label` | `VARCHAR(100)` | `-` | `-` | `NOT NULL` | Nama angkatan lulusan, contoh `'Angkatan 2026 (Al-Kautsar)'`. |
| `total_graduated` | `INT` | `-` | `-` | `NOT NULL` | Total siswa kelas XII yang ditetapkan lulus pada angkatan ini. |
| `decided_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Pejabat/Kurikulum yang mengeksekusi penetapan kelulusan. |
| `graduated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu penetapan kelulusan disahkan. |

## 18\. `graduation_batch_students`

Daftar detail siswa kelas XII lintas jurusan (`PPLG` & `TBS`) yang tergabung dalam `graduation_batches`.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key detail siswa lulus. |
| `graduation_batch_id` | `BIGINT` | `-` | `FK → graduation_batches.id` | `NOT NULL` | Induk angkatan kelulusan (`UNIQUE(graduation_batch_id, person_id)`). |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa kelas XII yang ditetapkan menjadi Alumni. |
| `last_class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel kelas XII terakhir siswa (misal `XII PPLG 1`, `XII PPLG 2`, atau `XII TBS 1`). |
| `career_status` | `VARCHAR(40)` | `-` | `-` | `NULL` | Pelacakan alumni BKK: `'KERJA'`, `'KULIAH'`, `'WIRAUSAHA'`, atau `'BELUM_TERDATA'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dicatat lulus. |

---

# BAGIAN 3 — ABSENSI GERBANG, MANAJEMEN PERIZINAN & JURNAL MAPEL

## 19\. `person_credentials`

Menyimpan daftar kredensial identitas absensi civitas secara fleksibel (menggantikan `attendance_cards` agar mendukung **RFID, Fingerprint, Face ID, maupun PIN**).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key kredensial civitas. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Pemilik kredensial di `people` (`NULL` bila stok kartu berstatus `'UNLINKED'`). |
| `device_id` | `BIGINT` | `-` | `FK → attendance_devices.id` | `NULL` | `NULL` untuk kartu RFID universal lintas gate; terisi bila template biometrik terikat terminal tertentu. |
| `credential_type` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'RFID'` | Jenis kredensial: `'RFID'`, `'FINGERPRINT'`, `'FACE_ID'`, atau `'PIN'`. |
| `credential_value` | `VARCHAR(150)` | `-` | `-` | `NOT NULL` | Nilai unik kredensial (UID kartu RFID, template ID biometrik, atau hash PIN), `UNIQUE(credential_type, credential_value)`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status kredensial: `'ACTIVE'`, `'UNLINKED'`, `'BLOCKED'`, `'LOST'`. |
| `is_active` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT true` | Flag aktif cepat saat verifikasi reader di gerbang. |
| `block_reason` | `TEXT` | `-` | `-` | `NULL` | Alasan pemblokiran jika status `'BLOCKED'`, misal `'Laporan kehilangan kartu oleh wali murid'`. |
| `issued_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Tanggal kredensial pertama kali diterbitkan. |
| `blocked_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu kredensial diblokir oleh admin. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 20\. `attendance_devices`

Menyimpan perangkat terminal reader gerbang di **Unit SMK Putra** maupun **Unit SMK Putri**.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key perangkat reader. |
| `educational_unit_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.educational_units.uuid` | `NOT NULL` | Unit lokasi perangkat (sumber otoritatif di backend untuk menentukan tap terjadi di Putra atau Putri). |
| `device_code` | `VARCHAR(50)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode identitas terminal, contoh `'GATE-PTRA-01'`, `'GATE-PTRI-01'`. |
| `device_name` | `VARCHAR(120)` | `-` | `-` | `NOT NULL` | Nama terminal tampil di monitoring, contoh `'Gate Utama Putra (Inbound-01)'`. |
| `device_type` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Arah reader: `'GATE_IN'`, `'GATE_OUT'`, atau `'MULTI_DIRECTION'`. |
| `device_token_hash` | `VARCHAR(255)` | `-` | `-` | `NOT NULL` | Hash API token autentikasi mesin terminal ke server. |
| `ip_address` | `VARCHAR(45)` | `-` | `-` | `NULL` | IP lokal perangkat terminal di jaringan sekolah, contoh `'192.168.10.21'`. |
| `location_description` | `VARCHAR(180)` | `-` | `-` | `NULL` | Lokasi fisik pemasangan reader, misal `'Pos Satpam Gerbang Depan Putra'`. |
| `last_seen_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Heartbeat ping terakhir reader untuk memantau status `ONLINE` / `OFFLINE`. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status mesin: `'ACTIVE'`, `'INACTIVE'`, `'MAINTENANCE'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 21\. `attendance_events`

Log mentah (_append-only_) setiap kejadian tap kredensial di gerbang ataupun input manual piket. Tidak pernah dihapus demi jejak audit.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key event mentah. |
| `event_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | Idempotency key pencegah duplikasi kirim dari perangkat. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa/Guru/Staf pemilik aktivitas tap. |
| `credential_id` | `BIGINT` | `-` | `FK → person_credentials.id` | `NULL` | Kredensial yang dipakai (`NULL` bila `source = 'MANUAL'`, misal lupa bawa kartu / input piket). |
| `device_id` | `BIGINT` | `-` | `FK → attendance_devices.id` | `NULL` | Terminal gate penerima tap (`NULL` bila `source = 'MANUAL'`). |
| `event_type` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Arah kejadian: `'CHECK_IN'` atau `'CHECK_OUT'`. |
| `event_time` | `TIMESTAMP` | `-` | `-` | `NOT NULL` | Stempel waktu tap aktual (UTC disimpan, ditampilkan `WIB`). |
| `source` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'RFID'` | Sumber data: `'RFID'`, `'FINGERPRINT'`, `'FACE_ID'`, `'PIN'`, atau `'MANUAL'`. |
| `validation_status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Hasil validasi server: `'VALID'`, `'REJECTED'`, `'REVIEW'`. |
| `reject_reason` | `VARCHAR(120)` | `-` | `-` | `NULL` | Alasan penolakan tap, contoh `'Debounce 15 detik'` atau `'Sebelum jam buka 06:30 WIB'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu record event ditulis ke database. |

## 22\. `permission_types`

Master konfigurasi **Jenis Perizinan** yang menentukan dampak kehadiran, kewajiban surat lampiran, dan status bebas tap gerbang.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key master jenis perizinan. |
| `code` | `VARCHAR(30)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode baku jenis izin: `'SAKIT'`, `'IZIN'`, `'TUGAS_LUAR'`, `'DISPENSASI'`. |
| `name` | `VARCHAR(120)` | `-` | `-` | `NOT NULL` | Nama jenis izin tampil di form & sidebar `Jenis Perizinan`, contoh `'Izin Sakit (Surat Dokter / UKS)'`. |
| `attendance_impact` | `VARCHAR(60)` | `-` | `-` | `NOT NULL` | Dampak otomatis ke `attendances`: `'Tidak Alpa (SICK)'`, `'Izin Resmi (EXCUSED)'`, `'Dikecualikan (OFFICIAL_DUTY)'`. |
| `requires_attachment` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT true` | Menandai apakah pemohon wajib menyertakan surat dokter/wali. |
| `free_gate` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT true` | Jika `true`, izin yang disetujui membebaskan siswa dari kewajiban tap gerbang & bebas Alpa. |
| `approver_role` | `VARCHAR(100)` | `-` | `-` | `NULL` | Jabatan peninjau izin, contoh `'Wali Kelas & Guru BK'` atau `'Kaprog PPLG/TBS & Waka Kesiswaan'`. |
| `description` | `TEXT` | `-` | `-` | `NULL` | Keterangan aturan dan syarat perizinan. |
| `is_active` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT true` | Menentukan apakah jenis izin tampil pada dropdown form pengajuan `Perizinan`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 23\. `attendance_permissions`

Header pengajuan perizinan siswa/guru (dapat digunakan untuk **1 orang personal** maupun **banyak orang partai/rombongan** melalui tabel anak `attendance_permission_persons`).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key header pengajuan perizinan. |
| `permission_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID unik pengajuan izin. |
| `permission_type_id` | `BIGINT` | `-` | `FK → permission_types.id` | `NOT NULL` | Referensi master jenis izin yang dipilih dari `permission_types`. |
| `title` | `VARCHAR(160)` | `-` | `-` | `NOT NULL` | Ringkasan keperluan izin, misal `'Delegasi LKS Jatim Bidang Web & Game Tech'`. |
| `reason` | `TEXT` | `-` | `-` | `NOT NULL` | Uraian alasan pengajuan izin. |
| `start_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL` | Tanggal & jam mulai berlakunya izin. |
| `end_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL` | Tanggal & jam selesai izin. |
| `scope_type` | `VARCHAR(30)` | `-` | `-` | `NOT NULL, DEFAULT 'FULL_DAY'` | Cakupan waktu: `'FULL_DAY'` atau `'PARTIAL_HOURS'` (jam mapel tertentu). |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'SUBMITTED'` | Cache status alur persetujuan terkini (`'DRAFT'`, `'SUBMITTED'`, `'APPROVED'`, `'REJECTED'`) agar query cepat. |
| `requested_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Pengguna/petugas/wali pembuat pengajuan izin. |
| `approved_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Wali kelas, BK, atau Waka yang menyetujui/menolak izin. |
| `approved_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu keputusan persetujuan diambil. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pengajuan dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 24\. `attendance_permission_persons`

Daftar peserta individu yang tercakup dalam pengajuan izin (memungkinkan 1 surat izin untuk 1 siswa atau banyak siswa sekaligus, dan menjadi FK `permission_person_id` di `attendances`).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key peserta perizinan (`permission_person_id` di `attendances`). |
| `permission_id` | `BIGINT` | `-` | `FK → attendance_permissions.id` | `NOT NULL` | Header surat izin (`UNIQUE(permission_id, person_id)`). |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa atau guru penerima izin/dispensasi. |
| `notes` | `TEXT` | `-` | `-` | `NULL` | Catatan khusus untuk peserta tersebut (bila berbeda dengan peserta lain). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu ditautkan. |

## 25\. `attendance_permission_statuses`

Timeline riwayat perubahan status persetujuan perizinan (*Hybrid Pattern*: melacak setiap transisi `DRAFT → SUBMITTED → APPROVED/REJECTED`, siapa yang memproses, dan waktunya).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key log status izin. |
| `permission_id` | `BIGINT` | `-` | `FK → attendance_permissions.id` | `NOT NULL` | Header izin yang berubah statusnya. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Nilai status: `'DRAFT'`, `'SUBMITTED'`, `'APPROVED'`, `'REJECTED'`. |
| `notes` | `TEXT` | `-` | `-` | `NULL` | Catatan verifikator atau alasan penolakan izin. |
| `changed_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Pemohon/Wali Kelas/Guru BK pelaksana perubahan status. |
| `changed_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Stempel waktu perubahan status terjadi. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu record ditulis. |

## 26\. `permission_targets`

Menentukan objek spesifik (unit, rombel, atau pertemuan mapel tertentu) yang terdampak oleh suatu izin.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key target pengecualian izin. |
| `permission_id` | `BIGINT` | `-` | `FK → attendance_permissions.id` | `NOT NULL` | Transaksi izin induknya. |
| `target_type` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Jenis sasaran: `'UNIT'`, `'CLASS'`, `'LESSON_MEETING'`, atau `'ASSIGNMENT'`. |
| `target_uuid` | `UUID` | `-` | `-` | `NOT NULL` | UUID objek sasaran sesuai `target_type`. |
| `effect` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Dampak pengecualian: `'EXCUSE_GATE'`, `'EXCUSE_LESSON'`, atau `'OFFICIAL_DUTY'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu target disimpan. |

## 27\. `automatic_attendance_rules`

Header jadwal **Presensi Otomatis** (seperti petugas piket lab PPLG, kebersihan, atau UKS) yang dapat diikuti banyak siswa melalui tabel anak `automatic_attendance_rule_persons`.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key header aturan piket otomatis. |
| `activity` | `VARCHAR(160)` | `-` | `-` | `NOT NULL` | Nama kegiatan piket, misal `'Piket Lab PPLG & Bengkel Pagi'` atau `'Piket UKS Putri'`. |
| `days_json` | `JSONB` | `-` | `-` | `NOT NULL` | Hari aktif berlaku piket, contoh `["Senin", "Kamis"]`. |
| `start_date` | `DATE` | `-` | `-` | `NULL` | Tanggal mulai periode jika tidak terus-menerus. |
| `end_date` | `DATE` | `-` | `-` | `NULL` | Tanggal selesai periode jika berjangka. |
| `is_forever` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT false` | Jika `true`, berlaku sepanjang tahun ajaran tanpa batas tanggal. |
| `status_effect` | `VARCHAR(120)` | `-` | `-` | `NOT NULL` | Efek status harian, misal `'Hadir Otomatis (Bebas Telat Pagi)'`. |
| `active` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT true` | Toggle aktif/nonaktif aturan piket. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 28\. `automatic_attendance_rule_persons`

Daftar peserta siswa/civitas pada aturan presensi otomatis (`automatic_attendance_rules`) agar 1 jadwal piket dapat digunakan untuk personal maupun rombongan.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key peserta aturan piket (`auto_rule_person_id` di `attendances`). |
| `auto_rule_id` | `BIGINT` | `-` | `FK → automatic_attendance_rules.id` | `NOT NULL` | Aturan piket induk (`UNIQUE(auto_rule_id, person_id)`). |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa/civitas penerima aturan presensi otomatis. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu ditautkan. |

## 29\. `attendances` _(Tabel Utama Kehadiran Harian Terpadu)_

Menyatukan rekap kehadiran harian **Siswa, Guru, dan Staf** per tanggal dan per unit SMK (mendukung penugasan lintas unit Putra & Putri untuk guru). Menggunakan **kolom FK eksplisit terpisah** (`attendance_rule_id`, `permission_person_id`, `auto_rule_person_id`) — **bukan polymorphic** — agar multi-kejadian dalam 1 hari (misal tap pagi + dispensasi pulang cepat) terekam bersamaan dengan proteksi Foreign Key PostgreSQL.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key catatan kehadiran harian (`attendances`). |
| `attendance_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID unik rekap harian untuk API & audit. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Civitas pemilik kehadiran hari tersebut (`UNIQUE(person_id, attendance_date, educational_unit_uuid)`). |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran aktif saat kehadiran dicatat (`2026/2027`). |
| `semester_id` | `BIGINT` | `-` | `FK → semesters.id` | `NOT NULL` | Semester aktif (`GANJIL`/`GENAP`) untuk agregasi rekap semester & BK. |
| `educational_unit_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.educational_units.uuid` | `NOT NULL` | Unit SMK kehadiran (`UNIT-SMK-PA` / `UNIT-SMK-PI`); guru lintas unit bisa memiliki 2 baris di hari sama (1 Putra, 1 Putri). |
| `teacher_unit_assignment_id` | `BIGINT` | `-` | `FK → teacher_unit_assignments.id` | `NULL` | Diisi apabila baris ini adalah evaluasi penugasan unit/lintas unit guru (`NULL` untuk siswa). |
| `attendance_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal efektif kehadiran, contoh `'2026-12-02'`. |
| `first_check_in_event_id` | `BIGINT` | `-` | `FK → attendance_events.id` | `NULL` | Referensi ke tap masuk paling awal yang sah di tabel `attendance_events`. |
| `last_check_out_event_id` | `BIGINT` | `-` | `FK → attendance_events.id` | `NULL` | Referensi ke tap pulang terakhir pada hari yang sama. |
| `attendance_rule_id` | `BIGINT` | `-` | `FK → attendance_rules.id` | `NULL` | FK eksplisit aturan jam masuk/pulang yang mengevaluasi tap gerbang pada hari tersebut. |
| `permission_person_id` | `BIGINT` | `-` | `FK → attendance_permission_persons.id` | `NULL` | FK eksplisit peserta izin disetujui (dapat tercatat bersamaan dengan `attendance_rule_id`, misal tap pagi + dispensasi siang). |
| `auto_rule_person_id` | `BIGINT` | `-` | `FK → automatic_attendance_rule_persons.id` | `NULL` | FK eksplisit peserta aturan piket/presensi otomatis. |
| `first_check_in_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Cache waktu masuk pertama, misal `'2026-12-02 06:34:12'` (mempercepat tampilan tabel tanpa join berat). |
| `last_check_out_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Cache waktu pulang terakhir. |
| `attendance_status` | `VARCHAR(25)` | `-` | `-` | `NOT NULL` | Status akhir harian: `'PRESENT'`, `'LATE'`, `'AUTO'`, `'ABSENT'`, `'SICK'`, `'LEAVE'`, `'OFFICIAL_DUTY'`, `'EXCUSED'`, `'PENDING'`, `'UNCONFIRMED'`. |
| `verification_status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'VERIFIED'` | Status verifikasi (`VERIFIED`, `PENDING`, `REVISED`). |
| `evaluated_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu mesin atau cronjob mengevaluasi final status hari tersebut. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu baris dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu terakhir diperbarui (misal saat koreksi piket atau tap pulang). |

## 30\. `lesson_meetings`

Header pertemuan jurnal mengajar guru per jadwal mapel (`Pertemuan ke-1 s.d. ke-16` / RTM).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key header pertemuan jurnal mapel. |
| `meeting_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID pertemuan untuk rute detail/cetak jurnal. |
| `schedule_id` | `BIGINT` | `-` | `FK → academic_schedules.id` | `NOT NULL` | Slot jadwal pelajaran asal (`UNIQUE(schedule_id, meeting_number)`). |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel yang diajar (misal `XII PPLG 1`). |
| `subject_id` | `BIGINT` | `-` | `FK → subjects.id` | `NOT NULL` | Mapel yang diajarkan. |
| `teacher_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru pengampu pelaksana tatap muka. |
| `teacher_attendance_id` | `BIGINT` | `-` | `FK → attendances.id` | `NULL` | Bukti bahwa guru telah tercatat hadir di tabel `attendances` pada unit terkait sebelum mengisi jurnal. |
| `meeting_number` | `SMALLINT` | `-` | `-` | `NOT NULL` | Nomor urut pertemuan KBM (`1` s.d. `16`, dengan ke-8 UTS dan ke-16 UAS). |
| `meeting_date` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal aktual tatap muka dilaksanakan. |
| `journal_topic` | `TEXT` | `-` | `-` | `NOT NULL` | Materi/bahasan pembelajaran yang ditulis guru pada jurnal pertemuan. |
| `learning_objective` | `TEXT` | `-` | `-` | `NULL` | Tujuan pembelajaran atau refleksi praktikum di kelas/lab. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'DRAFT'` | Status pengisian jurnal: `'DRAFT'` atau `'FINALIZED'`. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pertemuan dibuka. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu jurnal diperbarui/difinalisasi. |

## 31\. `journal_attendance` _(Tabel Utama Presensi Jurnal Mapel)_

Menyimpan daftar kehadiran **per siswa per pertemuan jurnal mapel (**`**P1–P16**`**)**, lengkap dengan hasil tarik otomatis dari `attendances` gerbang harian dan koreksi manual guru di kelas.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key absensi siswa pada jurnal mapel. |
| `lesson_meeting_id` | `BIGINT` | `-` | `FK → lesson_meetings.id` | `NOT NULL` | Pertemuan jurnal ke-1..16 yang sedang diisi (`UNIQUE(lesson_meeting_id, person_id)`). |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa peserta rombel pada mata pelajaran tersebut. |
| `attendance_id` | `BIGINT` | `-` | `FK → attendances.id` | `NULL` | Sumber penarikan otomatis 1-klik dari status tap gerbang & izin di tabel `attendances`. |
| `recommended_status` | `VARCHAR(25)` | `-` | `-` | `NOT NULL` | Rekomendasi status dari gerbang/izin sebelum koreksi: `'PRESENT'`, `'LATE'`, `'SICK'`, `'LEAVE'`, `'OFFICIAL_DUTY'`, `'EXCUSED'`, `'ABSENT'`. |
| `final_status` | `VARCHAR(25)` | `-` | `-` | `NOT NULL` | Status akhir yang disahkan guru pada matriks 16-RTM: `'HADIR'`, `'IZIN'`, `'SAKIT'`, atau `'ALPA'`. |
| `is_overridden` | `BOOLEAN` | `-` | `-` | `NOT NULL, DEFAULT false` | Bernilai `true` bila guru mengubah status berbeda dari tap gerbang (misal tap gerbang hadir pagi, tetapi bolos mapel siang). |
| `override_reason` | `TEXT` | `-` | `-` | `NULL` | Catatan guru bila terjadi perubahan/override status siswa di kelas. |
| `verified_by_person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Guru pengampu yang mengonfirmasi/memverifikasi baris absensi jurnal ini. |
| `verified_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Waktu verifikasi jurnal disahkan. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu baris dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu baris diperbarui. |

## 32\. `attendance_rules`

Menyimpan aturan batas jam presensi (buka check-in, batas tepat waktu, toleransi terlambat, rentang pulang, dan debounce reader).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key aturan jam presensi. |
| `educational_unit_uuid` | `UUID` | `-` | `Ref UUID → datacenter_db.educational_units.uuid` | `NULL` | `NULL` berlaku default untuk **Unit SMK Putra & Putri**. |
| `rule_code` | `VARCHAR(50)` | `-` | `-` | `NOT NULL, UNIQUE` | Kode aturan jadwal, contoh `'REGULER_PAGI_SMK'`, `'JUMAT_SMK'`, `'GURU_STAF'`. |
| `person_type` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'STUDENT'` | Sasaran aturan: `'STUDENT'`, `'TEACHER'`, atau `'STAFF'`. |
| `min_check_in` | `TIME` | `-` | `-` | `NOT NULL, DEFAULT '06:30'` | Jam paling awal reader menerima tap masuk (tap sebelumnya ditolak reader). |
| `on_time_end` | `TIME` | `-` | `-` | `NOT NULL, DEFAULT '07:00'` | Batas akhir dianggap `'PRESENT'` (tepat waktu). |
| `max_check_in` | `TIME` | `-` | `-` | `NOT NULL, DEFAULT '07:30'` | Batas akhir check-in terlambat (`LATE`); lewat dari jam ini ditandai untuk cutoff Alpa. |
| `min_check_out` | `TIME` | `-` | `-` | `NOT NULL, DEFAULT '15:00'` | Jam paling awal check-out pulang normal. |
| `max_check_out` | `TIME` | `-` | `-` | `NOT NULL, DEFAULT '17:30'` | Batas maksimal tap pulang sebelum diaudit sore hari. |
| `night_curfew` | `TIME` | `-` | `-` | `NULL, DEFAULT '21:00'` | Batas jam kegiatan sore/ekstrakurikuler. |
| `debounce_seconds` | `SMALLINT` | `-` | `-` | `NOT NULL, DEFAULT 15` | Jeda minimal antar-tap kartu yang sama agar tap ganda dalam \< 15 detik diabaikan sistem. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL, DEFAULT 'ACTIVE'` | Status aktif profil jam (`ACTIVE`, `INACTIVE`). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 33\. `notification_logs`

Menyimpan antrean dan riwayat pengiriman pesan WhatsApp maupun App Wali Murid (tap masuk, terlambat, cutoff Alpa, dan panggilan BK).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key log notifikasi. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa/civitas yang notifikasinya dikirim ke wali. |
| `recipient_phone` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Nomor WhatsApp tujuan penerima pesan. |
| `channel` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Kanal pengiriman: `'WHATSAPP'` atau `'MOBILE_APP'`. |
| `message_type` | `VARCHAR(40)` | `-` | `-` | `NOT NULL` | Kategori pemicu: `'TAP_IN'`, `'LATE'`, `'ABSENT'`, `'PERMISSION'`, `'BK_FOLLOW_UP'`. |
| `payload_summary` | `TEXT` | `-` | `-` | `NULL` | Isi ringkasan pesan yang dikirimkan ke orang tua/wali. |
| `status` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Status pengiriman: `'QUEUED'`, `'SENT'`, `'READ'`, atau `'FAILED'`. |
| `sent_at` | `TIMESTAMP` | `-` | `-` | `NULL` | Stempel waktu berhasil dikirim gateway WA/Push. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pesan masuk antrean. |

## 34\. `attendance_audit_logs`

Log audit tidak terhapus untuk mencatat setiap koreksi manual, override absensi jurnal, atau persetujuan izin penting.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key log audit. |
| `actor_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru/Piket/Admin yang melakukan perubahan data. |
| `entity_type` | `VARCHAR(50)` | `-` | `-` | `NOT NULL` | Nama entitas yang diubah, misal `'attendance'`, `'journal_attendance'`, `'attendance_permissions'`. |
| `entity_uuid` | `UUID` | `-` | `-` | `NOT NULL` | UUID baris target yang dimodifikasi. |
| `action` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Aksi yang dijalankan: `'MANUAL_OVERRIDE'`, `'APPROVED'`, `'FINALIZED'`, `'RESET'`. |
| `before_data` | `JSONB` | `-` | `-` | `NULL` | Snapshot nilai sebelum perubahan terjadi. |
| `after_data` | `JSONB` | `-` | `-` | `NULL` | Snapshot nilai sesudah perubahan disimpan. |
| `reason` | `TEXT` | `-` | `-` | `NULL` | Keterangan alasan koreksi/perubahan. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu audit terekam permanen. |

---

# BAGIAN 4 — KESISWAAN, POIN DISIPLIN & TINDAK LANJUT GURU BK

## 35\. `achievement_categories`

Master kategori prestasi positif siswa beserta bobot poin penambahannya.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key kategori prestasi. |
| `name` | `VARCHAR(140)` | `-` | `-` | `NOT NULL` | Nama kategori, contoh `'Juara Lomba Kompetensi (LKS / Olimpiade)'` atau `'Kehadiran Sempurna 100%'`. |
| `level` | `VARCHAR(60)` | `-` | `-` | `NOT NULL` | Tingkatan penghargaan: `'Sekolah'`, `'Lembaga'`, `'Kabupaten'`, `'Provinsi / Nasional'`. |
| `default_points` | `SMALLINT` | `-` | `-` | `NOT NULL` | Poin positif bawaan yang ditambahkan ke profil siswa, misal `30` atau `50`. |
| `description` | `TEXT` | `-` | `-` | `NULL` | Kriteria penerimaan kategori prestasi ini. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |

## 36\. `violation_categories`

Master kategori pelanggaran kedisiplinan siswa beserta tingkat pelanggaran, bobot poin, dan sanksi pembinaan bawaan.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key kategori pelanggaran. |
| `name` | `VARCHAR(140)` | `-` | `-` | `NOT NULL` | Nama pelanggaran, misal `'Terlambat Tap Gerbang (> 15 Menit)'` atau `'Alpa Mata Pelajaran'`. |
| `severity` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Tingkat pelanggaran: `'Ringan'`, `'Sedang'`, atau `'Berat'`. |
| `default_points` | `SMALLINT` | `-` | `-` | `NOT NULL` | Bobot poin pelanggaran bawaan, contoh `10`, `15`, atau `25`. |
| `default_sanction` | `TEXT` | `-` | `-` | `NULL` | Rekomendasi pembinaan awal (misal piket kebersihan atau surat peringatan SP1). |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |

## 37\. `student_points`

Header ringkasan saldo poin prestasi & pelanggaran siswa per semester agar dashboard web maupun App Mobile Wali langsung membaca summary tanpa perlu menjalankan query `SUM()` berulang kali.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key ringkasan poin siswa. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa pemilik saldo poin (`UNIQUE(person_id, academic_year_id, semester_id)`). |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran saldo poin. |
| `semester_id` | `BIGINT` | `-` | `FK → semesters.id` | `NOT NULL` | Semester (`GANJIL`/`GENAP`) saldo poin. |
| `achievement_points` | `INT` | `-` | `-` | `NOT NULL, DEFAULT 0` | Total akumulasi poin positif prestasi pada periode aktif, misal `80`. |
| `violation_points` | `INT` | `-` | `-` | `NOT NULL, DEFAULT 0` | Total akumulasi poin pelanggaran pada periode aktif, misal `15`. |
| `net_points` | `INT` | `-` | `-` | `NOT NULL, DEFAULT 0` | Selisih bersih (`achievement_points - violation_points`), misal `65`. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu terakhir saldo header diperbarui otomatis saat transaksi poin baru masuk. |

## 38\. `student_point_transactions`

Mencatat detail transaksi poin prestasi maupun pelanggaran siswa per semester (menggunakan **Pilihan A Non-Polymorphic**: `2 FK eksplisit nullable` + `is_positive` agar tetap dilindungi Foreign Key PostgreSQL).

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key transaksi poin kesiswaan. |
| `student_point_id` | `BIGINT` | `-` | `FK → student_points.id` | `NOT NULL` | Merujuk ke header ringkasan saldo `student_points` periode tersebut. |
| `person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa penerima poin prestasi/pelanggaran. |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NULL` | Rombel siswa saat kejadian tercatat. |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran transaksi poin. |
| `semester_id` | `BIGINT` | `-` | `FK → semesters.id` | `NOT NULL` | Semester (`GANJIL`/`GENAP`) transaksi poin. |
| `is_positive` | `BOOLEAN` | `-` | `-` | `NOT NULL` | `true` = poin positif (Prestasi), `false` = poin pelanggaran. |
| `kind` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Label modul: `'PRESTASI'` atau `'PELANGGARAN'`. |
| `achievement_category_id` | `BIGINT` | `-` | `FK → achievement_categories.id` | `NULL` | FK eksplisit kategori prestasi (diisi bila `is_positive = true`). |
| `violation_category_id` | `BIGINT` | `-` | `FK → violation_categories.id` | `NULL` | FK eksplisit kategori pelanggaran (diisi bila `is_positive = false`). |
| `title` | `VARCHAR(200)` | `-` | `-` | `NOT NULL` | Uraian kejadian, contoh `'Juara 1 LKS Web & Game Tech'` atau `'Rekap Absensi BK: 4x Alpa'`. |
| `points` | `SMALLINT` | `-` | `-` | `NOT NULL` | Nilai bobot poin kejadian. |
| `handler_person_id` | `BIGINT` | `-` | `FK → people.id` | `NULL` | Guru, Guru BK, atau Wali Kelas pencatat/penangan kasus. |
| `handler_name` | `VARCHAR(140)` | `-` | `-` | `NOT NULL` | Cache nama pencatat untuk tampilan riwayat cepat. |
| `sanction` | `TEXT` | `-` | `-` | `NULL` | Tindak lanjut atau sanksi pembinaan yang diberikan (`'-'` untuk prestasi). |
| `status` | `VARCHAR(30)` | `-` | `-` | `NOT NULL` | Status penanganan: `'Terverifikasi'`, `'Dalam Pembinaan'`, atau `'Selesai Dibina'`. |
| `recorded_at` | `DATE` | `-` | `-` | `NOT NULL` | Tanggal pencatatan kejadian. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu diperbarui. |

## 39\. `bk_follow_ups`

Menyimpan riwayat triage dan layanan tindak lanjut **Guru Bimbingan Konseling (BK)** yang berasal dari halaman **Rekap Presensi Terpadu (**`**RekapBk**`**)**.

| Nama Kolom | Tipe Data | PK | FK (Referensi) | Nullable / Constraint | Penjelasan & Contoh Data Nantinya |
| --- | --- | --- | --- | --- | --- |
| `id` | `BIGINT` | ✓ PK (Auto) | `-` | `NOT NULL` | Primary key catatan tindak lanjut BK. |
| `follow_up_uuid` | `UUID` | `-` | `-` | `NOT NULL, UNIQUE` | UUID unik sesi tindak lanjut BK. |
| `student_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Siswa yang ditangani oleh Guru BK. |
| `counselor_person_id` | `BIGINT` | `-` | `FK → people.id` | `NOT NULL` | Guru BK penanggung jawab penanganan siswa tersebut. |
| `class_id` | `BIGINT` | `-` | `FK → classes.id` | `NOT NULL` | Rombel siswa bersangkutan (`XII PPLG 1`, `XII TBS 1`, dll.). |
| `academic_year_id` | `BIGINT` | `-` | `FK → academic_years.id` | `NOT NULL` | Tahun ajaran periode penanganan BK. |
| `semester_id` | `BIGINT` | `-` | `FK → semesters.id` | `NOT NULL` | Semester periode penanganan BK. |
| `risk_level` | `VARCHAR(20)` | `-` | `-` | `NOT NULL` | Tingkat risiko hasil rekap: `'CRITICAL'` (Alpa $\\ge 3$), `'WARNING'` (Telat $\\ge 5$ / UKS), `'SAFE'`. |
| `action_type` | `VARCHAR(80)` | `-` | `-` | `NOT NULL` | Bentuk layanan: `'Panggilan Orang Tua / Wali'`, `'Konseling Individu'`, `'Home Visit Terjadwal'`, `'Pembinaan & Kontrak Belajar'`, `'Koordinasi Kesehatan UKS'`. |
| `alpha_count` | `SMALLINT` | `-` | `-` | `NOT NULL, DEFAULT 0` | Snapshot total Alpa siswa saat tindak lanjut dibuat. |
| `consecutive_alpha` | `SMALLINT` | `-` | `-` | `NOT NULL, DEFAULT 0` | Snapshot jumlah hari Alpa berturut-turut saat ditangani. |
| `late_count` | `SMALLINT` | `-` | `-` | `NOT NULL, DEFAULT 0` | Snapshot jumlah keterlambatan pada periode berjalan. |
| `notes` | `TEXT` | `-` | `-` | `NOT NULL` | Hasil konseling, akar masalah ketidakhadiran, serta rencana tindak lanjut. |
| `point_transaction_id` | `BIGINT` | `-` | `FK → student_point_transactions.id` | `NULL` | Terisi bila Guru BK mencentang eskalasi kasus ke Log Pelanggaran Kesiswaan. |
| `notification_log_id` | `BIGINT` | `-` | `FK → notification_logs.id` | `NULL` | Terisi bila Guru BK mengirim notifikasi panggilan/ringkasan via WhatsApp Wali Murid. |
| `followed_up_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu pelaksanaan sesi/tindak lanjut BK. |
| `created_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu record dibuat. |
| `updated_at` | `TIMESTAMP` | `-` | `-` | `NOT NULL, DEFAULT now()` | Waktu record diperbarui. |