# Daftar Menu & Arsitektur Navigasi — E-SMK AMT Mobile (Flutter)

Aplikasi dibangun sebagai **1 Aplikasi Flutter Multi-Role** menggunakan SSO Data Center (`users.uuid`), sehingga tampilan menu menyesuaikan peran aktif akun yang login:

1.  **Mode Orang Tua / Wali Murid (**`**WALI_MURID**`**)**
2.  **Mode Guru, Wali Kelas & Guru BK (**`**GURU_MAPEL**`**,** `**WALI_KELAS**`**,** `**GURU_BK**`**)** — mendukung pergantian peran/konteks cepat jika satu guru memiliki lebih dari satu tugas.

---

## 1\. Alur Autentikasi & Onboarding (Semua Peran)

| ID Layar | Nama Menu / Layar | Deskripsi Singkat |
| --- | --- | --- |
| `AUTH-01` | **Splash & Auto-Session Check** | Memeriksa token OAuth2/PKCE tersimpan di Flutter Secure Storage dan status koneksi. |
| `AUTH-02` | **Login SSO E-SMK AMT** | Masuk memakai akun portal Data Center (username/NISN/NIP/email + password atau OAuth SSO). |
| `AUTH-03` | **Pilih Anak / Pilih Peran** | Muncul bila Wali punya >1 anak (misal Putra di PPLG & Putri di TBS) atau Guru merangkap Wali Kelas & BK. |

---

## 2\. Daftar Menu Mode Orang Tua / Wali Murid (Bottom Bar 5 Tab)

### Bottom Navigation Bar (Wali Murid)

1.  **Beranda** (`/wali/beranda`)
2.  **Presensi** (`/wali/presensi`)
3.  **Notifikasi** (`/wali/notifikasi` — _dengan badge unread merah_)
4.  **Akademik** (`/wali/akademik`)
5.  **Profil** (`/wali/profil`)

### Rincian Lengkap Menu & Sub-Layar (Wali Murid)

| Grup Menu | ID Layar | Nama Menu | Fungsi & Konten Utama |
| --- | --- | --- | --- |
| **Beranda** | `WL-HOME-01` | **Ringkasan Anak Hari Ini** | Kartu siswa (Foto, **NISN**, Rombel `XII PPLG 1` / `X TBS 1`, Unit SMK Putra/Putri), status tap gerbang hari ini (`Tepat Waktu`, `Terlambat`, `Belum Tap`, `Izin`), 4 kartu statistik (Persentase Hadir, Sisa/Alpa, Poin Prestasi, Poin Pelanggaran), serta shortcut cepat **Ajukan Izin** & **Cek Jadwal**. |
| **Presensi & Izin** | `WL-ATT-01` | **Kalender & Log Tap RFID** | Riwayat harian tap masuk & tap pulang beserta nama terminal gerbang (`Gate Utama Putra/Putri`) dengan filter bulan & status (`H`, `T`, `I`, `S`, `A`). |
|   | `WL-ATT-02` | **Presensi Per Mata Pelajaran** | Ringkasan kehadiran di jam KBM mapel (`P1–P16`), agar wali mengetahui apabila anak sudah tap gerbang pagi tetapi tidak hadir pada jam pelajaran tertentu. |
|   | `WL-PRM-01` | **Daftar & Ajukan Izin Online** | Tombol `+ Ajukan Izin` (pilih Jenis Perizinan aktif dari `permission_types`: Sakit/Izin Keluarga, tanggal, alasan, unggah foto surat dokter/wali) + timeline status (`Menunggu` → `Disetujui` → `Ditolak`). |
| **Notifikasi** | `WL-NTF-01` | **Kotak Masuk Notifikasi Real-Time** | Feed notifikasi kronologis dari sistem (`TAP_IN`, `LATE`, `ABSENT Cutoff 08:30`, `CHECK_OUT`, `PERMISSION_DECISION`, `BK_FOLLOW_UP`), filter kategori, tandai sudah dibaca. |
|   | `WL-NTF-02` | **Detail Panggilan / Pesan BK** | Tampilan khusus surat/pesan dari Guru BK atau Wali Kelas beserta alasan (misal `Alpa >= 3 hari`), jadwal pertemuan, dan tombol **"Konfirmasi Hadir / Balas Pesan"**. |
| **Akademik & Nilai** | `WL-AKD-01` | **Jadwal Pelajaran & Agenda** | Jadwal KBM mingguan anak (`Senin–Sabtu`, jam JP, ruangan lab/studio, nama guru) + agenda **Kalender Akademik** (PKL Industri PPLG, Magang TBS, UTS/UAS, Libur). |
|   | `WL-GRD-01` | **Nilai Sumatif, Praktik & Rapor** | Daftar nilai pengetahuan, nilai praktik kejuruan PPLG/TBS, progres kompetensi/tugas, serta ringkasan nilai rapor semester (`T.A. 2026/2027 • Semester Ganjil`). |
|   | `WL-DSC-01` | **Riwayat Prestasi, Disiplin & Konseling BK** | Daftar poin prestasi (`+`) & pelanggaran (`-`), catatan pembinaan, serta ringkasan hasil sesi konseling BK anak. |
| **Profil & Lainnya** | `WL-PRF-01` | **Profil Anak, Wali & Kontak Sekolah** | Data lengkap siswa (`NISN`, Wali Kelas, Guru BK Pendamping, status kartu RFID), switcher ganti anak, kontak WhatsApp Wali Kelas & Guru BK, serta pengaturan notifikasi push. |

---

## 3\. Daftar Menu Mode Guru / Wali Kelas / Guru BK (Bottom Bar 5 Tab)

### Bottom Navigation Bar (Guru & Staf Akademik)

1.  **Beranda** (`/guru/beranda`)
2.  **Jurnal & Kelas** (`/guru/jurnal`)
3.  **Perizinan** (`/guru/perizinan` — _badge jumlah menunggu verifikasi_)
4.  **BK & Disiplin** (`/guru/bk`)
5.  **Profil** (`/guru/profil`)

### Rincian Lengkap Menu & Sub-Layar (Guru / Wali Kelas / BK)

| Grup Menu | ID Layar | Nama Menu | Role Terkait | Fungsi & Konten Utama |
| --- | --- | --- | --- | --- |
| **Beranda Guru** | `GR-HOME-01` | **Dashboard Mengajar & Presensi** | Semua Guru | Status tap gerbang guru hari ini per unit tugas (`Unit SMK Putra` / `Putri` / `Lintas Unit`), jadwal mengajar hari ini (`JP1–JP4`), alert siswa rawan BK, dan jumlah izin pending. |
| **Jurnal & Mapel** | `GR-JRN-01` | **Daftar Mapel & Kelas Diampu** | Guru Mapel | Daftar kelas & mapel pada semester aktif beserta progres realisasi tatap muka (`12/16 TM • 75%`). |
|   | `GR-JRN-02` | **Matriks Pertemuan (P1–P16)** | Guru Mapel | Ringkasan realisasi pertemuan ke-1 s.d. ke-16 per mapel dan akses cepat buka pertemuan baru. |
|   | `GR-JRN-03` | **Input Jurnal & Tarik Absensi Gerbang** | Guru Mapel | Form topik materi & refleksi + tombol `**Tarik Status Gerbang & Izin**` untuk mengisi otomatis roster kelas (`✓`, `I`, `S`, `A`), koreksi per siswa, dan tombol **Finalisasi**. |
| **Perizinan** | `GR-PRM-01` | **Verifikasi Pengajuan Izin Siswa** | Wali Kelas, BK, Piket | Daftar pengajuan izin dari wali murid & petugas, preview foto surat dokter, serta aksi 1-klik **Setujui** / **Tolak** (dengan catatan). |
|   | `GR-PRM-02` | **Buat Izin / Tugas Luar Siswa** | Guru / Pembina | Form pengajuan izin rombongan (partai, misal delegasi LKS PPLG / pameran TBS) untuk banyak siswa sekaligus. |
| **BK & Disiplin** | `GR-BK-01` | **Triage Rekap Siswa (Fokus Guru BK)** | Guru BK, Wali Kelas | Daftar prioritas siswa berdasarkan risiko: **Kritis (**`**Alpa ≥ 3**`**)**, **Pantauan (**`**Telat ≥ 5**` **/ UKS)**, lengkap dengan rincian `H/T/I/S/A` & Alpa beruntun. |
|   | `GR-BK-02` | **Form Tindak Lanjut & Panggilan Wali** | Guru BK | Catat **Panggilan Orang Tua/Wali**, **Konseling Individu**, atau **Home Visit**, opsi eskalasi ke log pelanggaran, serta kirim notifikasi langsung ke App Mobile Wali & WA. |
|   | `GR-DSC-01` | **Catat Cepat Prestasi / Pelanggaran** | Guru, Wali Kelas, BK | Input cepat poin prestasi (`+`) atau pelanggaran (`-`) di lapangan dengan pemilihan kategori & siswa (cari nama/`NISN`). |
| **Nilai & Profil** | `GR-GRD-01` | **Input Nilai Ringkas / Praktik** | Guru Mapel | Melihat/memperbarui nilai sumatif & praktik kejuruan siswa per rombel (Fase 2 / lanjutan). |
|   | `GR-PRF-01` | **Profil Guru, Penempatan Unit & Jadwal** | Semua Guru | Profil `NIP`, daftar penugasan unit Putra/Putri, riwayat tap gerbang guru bulanan, dan log notifikasi terkirim. |

---

## 4\. Peta Deep Link Notifikasi Push (FCM → Layar Tujuan)

| Tipe Event Notifikasi | Penerima | Aksi Saat Notifikasi Di-tap |
| --- | --- | --- |
| `TAP_IN` / `LATE` / `CHECK_OUT` | Wali Murid | Langsung membuka `WL-ATT-01` (Log Tap RFID tanggal hari ini). |
| `ABSENT` _(Cutoff 08:30 WIB)_ | Wali Murid | Membuka `WL-NTF-02` dengan tombol cepat **"Ajukan Izin / Beri Keterangan"**. |
| `PERMISSION_DECISION` | Wali Murid | Membuka detail izin terkait di `WL-PRM-01`. |
| `BK_FOLLOW_UP` _(Panggilan Wali)_ | Wali Murid | Membuka surat panggilan resmi `WL-NTF-02` dengan tombol konfirmasi hadir. |
| `PERMISSION_SUBMITTED` | Wali Kelas / BK | Langsung membuka halaman verifikasi `GR-PRM-01`. |
| `BK_RISK_ALERT` _(Cronjob 22:00)_ | Guru BK | Langsung membuka tab Kritis pada `GR-BK-01`. |