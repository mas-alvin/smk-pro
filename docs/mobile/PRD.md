# Product Requirements Document (PRD) — E-SMK AMT Mobile (Flutter)

**Nama Produk:** E-SMK AMT Mobile (Portal Wali Murid & Manajemen Guru/BK)  
**Platform Target:** Android & iOS (Flutter 3.x + Material 3)  
**Cakupan Lembaga:** Khusus **SMK Al-Mujtama' (Unit SMK Putra & Unit SMK Putri)** — Jurusan **PPLG (Putra & Putri)** dan **TBS (Putri)**  
**Backend Terhubung:** `akademik_db` + `datacenter_db` (OAuth 2.0 SSO + REST API Laravel + Firebase Cloud Messaging)  
**Versi Dokumen:** 1.0 (2 Desember 2026)

---

## 1. Latar Belakang & Masalah yang Diselesaikan

Saat ini pencatatan tap kartu RFID di gerbang, izin siswa, jurnal mapel `P1–P16`, serta rekapitulasi Guru BK berjalan di aplikasi web pusat (`E-SMK AMT`). Namun di lapangan:
1. **Orang Tua / Wali Murid** membutuhkan **notifikasi real-time di HP** ketika anaknya terlambat tap masuk (`LATE`), sakit, izin disetujui, pulang sekolah (`CHECK_OUT`), atau belum tap melewati cutoff `08:30 WIB` (`ABSENT`) — bukan sekadar pesan teks satu arah di WhatsApp, melainkan aplikasi khusus tempat mereka bisa memantau langsung kehadiran, nilai, jadwal, poin disiplin, hingga mengajukan izin online.
2. **Guru Mapel, Wali Kelas & Guru BK** membutuhkan akses mobile yang praktis saat berada di kelas/lab PPLG, studio TBS, atau di lapangan agar bisa mengisi jurnal & menarik presensi gerbang 1-klik, menyetujui izin anak dengan foto surat, dan menindaklanjuti siswa prioritas BK secara cepat tanpa selalu membuka laptop.

---

## 2. Target Pengguna & Persona

| Persona | Peran Sistem (`RBAC`) | Tujuan Utama di Aplikasi Mobile |
| :--- | :--- | :--- |
| **Orang Tua / Wali Murid** | `WALI_MURID` | Menerima notif real-time kehadiran anak, memantau riwayat absensi gerbang & mapel, mengecek jadwal & nilai rapor/sumatif, memantau poin prestasi/pelanggaran, mengajukan izin sakit/keluarga + lampiran surat, serta merespons panggilan Guru BK. |
| **Guru Pengampu Mapel** | `GURU_MAPEL` | Melihat jadwal mengajar & status tap gerbang per unit (Putra/Putri/Lintas Unit), mengisi jurnal pertemuan `P1–P16`, tarik status absensi gerbang 1-klik, dan finalisasi presensi kelas. |
| **Wali Kelas** | `WALI_KELAS` | Memverifikasi izin siswa di rombelnya, memantau keterlambatan harian siswa binaan, dan melihat ringkasan poin serta nilai kelas wali. |
| **Guru BK (Konselor)** | `GURU_BK` | Melakukan triage siswa rawan (`Alpa ≥ 3 hari` / `Telat ≥ 5 kali`), mencatat konseling/panggilan orang tua (`bk_follow_ups`), eskalasi poin, dan mengirim panggilan langsung ke app mobile wali. |

---

## 3. Ruang Lingkup Fitur (Scope MVP vs Fase Lanjutan)

### 3.1 Fitur Mode Wali Murid

| Modul | Kode | Fitur & Kebutuhan Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **Auth & Switcher** | `FR-WL-01` | Login SSO Data Center + dukungan multi-anak dalam 1 akun wali (misal 1 siswa di `XII PPLG 1 Putra` dan 1 di `X TBS 1 Putri`). | **MVP** |
| **Notifikasi Push & Inbox** | `FR-WL-02` | Menerima notifikasi push FCM real-time untuk event: `TAP_IN` (tepat waktu), `LATE` (terlambat + menit), `ABSENT` (cutoff `08:30 WIB`), `CHECK_OUT`, `PERMISSION_DECISION`, dan `BK_FOLLOW_UP`, tersimpan rapi di Kotak Masuk dengan status dibaca (`READ`). | **MVP** |
| **Beranda Anak 360°** | `FR-WL-03` | Kartu profil siswa (**NISN**, Rombel, Jurusan PPLG/TBS, Unit Putra/Putri, Nama Wali Kelas & Guru BK), status tap gerbang hari ini, dan ringkasan persentase kehadiran + poin. | **MVP** |
| **Riwayat Presensi** | `FR-WL-04` | Kalender kehadiran bulanan + detail log tap masuk/keluar harian (`attendance_events` & `attendance`) serta tab **Presensi Mapel** (`journal_attendance`) agar wali tahu ketidakhadiran per mata pelajaran. | **MVP** |
| **Pengajuan Izin Online** | `FR-WL-05` | Form ajukan izin (`permission_types`: Sakit / Izin Keluarga), pilih rentang tanggal, tulis alasan, unggah foto surat dokter/wali (`JPG/PNG/WEBP ≤ 2 MB`), serta pantau timeline persetujuan secara real-time. | **MVP** |
| **Nilai & Akademik** | `FR-WL-06` | Melihat jadwal pelajaran mingguan anak, kalender event (PKL Industri PPLG, Magang TBS, UTS/UAS, Libur), serta **Rekap Nilai** (nilai tugas, praktik kejuruan, UTS, UAS, dan rapor per semester aktif). | **MVP / Fase 1B** |
| **Prestasi, Pelanggaran & BK** | `FR-WL-07` | Melihat detail riwayat poin prestasi (`+`), pelanggaran (`-`), catatan pembinaan, surat panggilan resmi dari Guru BK beserta tombol konfirmasi kehadiran pertemuan wali. | **MVP** |

### 3.2 Fitur Mode Guru / Wali Kelas / Guru BK

| Modul | Kode | Fitur & Kebutuhan Fungsional | Prioritas |
| :--- | :--- | :--- | :--- |
| **Multi-Role Switcher** | `FR-GR-01` | Satu akun guru dapat beralih peran aktif sesuai tugas (`Guru Mapel`, `Wali Kelas`, `Guru BK`) sesuai scope `user_role_assignments`. | **MVP** |
| **Dashboard Guru Harian** | `FR-GR-02` | Menampilkan status tap gerbang guru hari ini per unit tugas (`Unit SMK Putra`, `Unit SMK Putri`, atau `Lintas Unit Pa/Pi`) serta daftar jadwal mengajar hari ini. | **MVP** |
| **Jurnal & Absensi Mapel** | `FR-GR-03` | Membuka pertemuan `P1–P16`, mengisi topik materi, tombol **`Tarik Status Gerbang & Izin`** dari tabel `attendance`, override status siswa (`✓`, `I`, `S`, `A`), dan **Finalisasi** pertemuan. | **MVP** |
| **Approval Perizinan** | `FR-GR-04` | Daftar pengajuan izin masuk dari wali murid, lihat lampiran foto surat, dan 1-klik **Setujui** / **Tolak** (yang otomatis menyinkron status izin bebas alpa ke gerbang & mapel). | **MVP** |
| **Triage & Tindak Lanjut BK** | `FR-GR-05` | Daftar siswa berisiko (`CRITICAL: Alpa ≥ 3`, `WARNING: Telat ≥ 5 / UKS`) lengkap dengan rincian `H/T/I/S/A` & Alpa beruntun; catat konseling/panggilan wali (`bk_follow_ups`), eskalasi poin, dan kirim notif langsung ke App Wali. | **MVP** |
| **Catat Cepat Disiplin** | `FR-GR-06` | Cari siswa berdasarkan nama/**NISN**, pilih kategori prestasi/pelanggaran, simpan transaksi poin langsung dari lapangan. | **MVP** |
| **Penilaian Ringkas** | `FR-GR-07` | Melihat & memperbarui nilai praktik kejuruan/sumatif siswa pada kelas yang diampu. | **Fase 2** |

---

## 4. Alur Notifikasi Real-Time & Integrasi Backend

```
[Event Sistem: Tap Gerbang / Cutoff 08:30 / Izin Disetujui / Panggilan BK]
                                   │
                                   ▼
                 [Laravel Queue + notification_logs]
                                   │
             ┌─────────────────────┴──────────────────────┐
             ▼                                            ▼
    [FCM Push Notification]                     [WhatsApp Gateway]
   (Ke Token HP Wali di Flutter)               (Fallback / Backup WA)
             │
             ▼
  [Wali Tap Notif di HP -> Deep Link Membuka Layar Detail Absensi / Panggilan BK]
```

### Kebutuhan Endpoint REST API (Laravel → Flutter)

| Kelompok | Endpoint Konseptual | Keterangan |
| --- | :--- | :--- |
| **Auth & Push** | `POST /api/v1/mobile/login`, `POST /api/v1/mobile/fcm-token` | Login SSO & registrasi token FCM perangkat Android/iOS. |
| **Wali Murid** | `GET /api/v1/wali/children`, `GET /api/v1/wali/students/{nisn}/summary` | Daftar anak & ringkasan hari ini. |
| **Notifikasi** | `GET /api/v1/mobile/notifications`, `PATCH /api/v1/mobile/notifications/{id}/read` | Feed kotak masuk pesan & status baca (`READ`). |
| **Presensi & Izin** | `GET /api/v1/wali/students/{nisn}/attendance`, `POST /api/v1/wali/permissions` | Log tap gerbang + absensi mapel + ajukan izin + upload surat. |
| **Nilai & Jadwal** | `GET /api/v1/wali/students/{nisn}/schedule`, `GET /api/v1/wali/students/{nisn}/grades` | Jadwal mingguan, agenda kalender, & nilai sumatif/rapor. |
| **Guru & BK** | `GET /api/v1/guru/schedules/today`, `POST /api/v1/guru/lesson-meetings/{id}/pull-gate`, `POST /api/v1/guru/permissions/{id}/decide`, `GET /api/v1/bk/recap`, `POST /api/v1/bk/follow-ups` | Operasional mengajar, approval izin, & triage BK mobile. |

---

## 5. Kebutuhan Non-Fungsional & Keamanan Mobile (`SECURITY.md`)

1. **Penyimpanan Token Aman:** Token akses OAuth/Sanctum disimpan di `flutter_secure_storage` (Keychain/EncryptedSharedPreferences), **bukan** plain `SharedPreferences`.
2. **Idempotency & Anti-Double Submit:** Semua tombol aksi kritis (`Ajukan Izin`, `Setujui/Tolak`, `Finalisasi Jurnal`, `Simpan Tindak Lanjut BK`) menerapkan debounce/loading lock dan mengirim `idempotency_key` (`UUID`) ke backend.
3. **Validasi Upload Lampiran Izin:** Hanya menerima foto `JPEG`/`PNG`/`WEBP` ukuran $\le 2\text{ MB}$ dengan pengecekan tipe file di sisi backend.
4. **Scope Authorization Ketat:** Akun `WALI_MURID` hanya diizinkan mengakses `NISN` anak kandung/binaan terdaftar; `GURU_MAPEL` & `WALI_KELAS` dibatasi per scope `CLASS` / `EDUCATIONAL_UNIT`.
5. **Mode Offline-Friendly (Read Cache):** Jadwal pelajaran, profil anak (`NISN`), dan log notifikasi terakhir di-cache lokal agar tetap terbaca saat koneksi seluler lemah.
