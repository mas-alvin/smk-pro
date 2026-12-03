# Design System & Spesifikasi UI untuk Google Stitch (`design.md`)

**Aplikasi:** E-SMK AMT Mobile (Flutter — Wali Murid & Guru/BK)  
**Referensi Visual Utama:** [mobile_ui_layout.jpg](./mobile_ui_layout.jpg)  
**Estetika Utama:** *Clean Academic Precision* (Anti-AI-Slop) — diturunkan langsung dari UI web **E-SMK AMT** (`AppLayout.jsx`, `StatCard.jsx`, `Button.jsx`, `app.css`), menggunakan sidebar/header emerald tua `#044735`, tombol aksi `#047857`, highlight aktif `#BEF264`, kartu putih `#FFFFFF` berborder `1px` `#E2E8F0` + *left accent stripe* `3px`, tanpa gradien ungu/neon maupun kartu bertumpuk berlebihan.

---

## 1. Design Tokens (Disinkronkan 1:1 dengan UI Web E-SMK AMT)

### 1.1 Palet Warna (Sumber: `AppLayout.jsx`, `Button.jsx`, `StatCard.jsx`)

| Token | Hex | Sumber Web (`Tailwind / CSS`) | Kegunaan di Mobile |
| :--- | :--- | :--- | :--- |
| `brandPrimary` | `#044735` | `bg-[#044735]` (`AppLayout.jsx`) | Header App Bar Beranda Wali & Workspace Guru, latar banner identitas. |
| `brandPrimaryHover` | `#033528` | `emerald-950` | Gradient akhir tipis / status bar sistem di atas `#044735`. |
| `ctaPrimary` | `#047857` | `bg-emerald-700` (`Button.jsx`) | Tombol aksi utama (`Primary CTA` seperti *Ajukan Izin*, *Konfirmasi Hadir*, *Finalisasi*). |
| `ctaPrimaryPressed` | `#065F46` | `hover:bg-emerald-800` | State tekan tombol utama. |
| `brandAccentLime` | `#BEF264` | `border-lime-300` / `text-lime-300` (`app.css`) | Garis bawah tab aktif / indikator aktif di atas permukaan gelap `#044735`. |
| `onlineIndicator` | `#A3E635` | `bg-lime-400` (`AppLayout.jsx`) | Titik status aktif perangkat/sesi pada avatar di header gelap. |
| `surfaceCanvas` | `#F8FAFC` | `bg-slate-50` (`AppLayout.jsx`) | Latar belakang utama seluruh layar mobile. |
| `surfaceSubtle` | `#F1F5F9` | `bg-slate-100` | Latar segmented tab inactive & badge netral. |
| `surfaceCard` | `#FFFFFF` | `bg-white` (`StatCard.jsx`) | Permukaan kartu utama, modal bottom-sheet, dan daftar notifikasi. |
| `borderSubtle` | `#E2E8F0` | `border-slate-200/90` | Garis tepi `1px` di seluruh kartu & divider (menggantikan drop-shadow berat). |
| `textPrimary` | `#0F172A` | `text-slate-900` | Judul layar, nama siswa/guru, dan angka KPI utama. |
| `textBody` | `#334155` | `text-slate-700` | Teks isi pesan, catatan izin, dan label tombol sekunder. |
| `textSecondary` | `#64748B` | `text-slate-500` | Subjudul, label uppercase (`11px`), metadata `NISN`/`NIP`. |
| `stripeEmerald` / `semanticPresent` | `#10B981` / `#059669` (`#ECFDF5`) | `bg-emerald-500` / `bg-emerald-50 text-emerald-600` | Stripe kiri `3px` & status **Hadir Tepat Waktu / Aman / Disetujui**. |
| `stripeBlue` / `semanticInfo` | `#3B82F6` / `#2563EB` (`#EFF6FF`) | `bg-blue-500` / `bg-blue-50 text-blue-600` | Stripe kiri `3px` & status **Izin Resmi / PKL / Akademik**. |
| `stripeAmber` / `semanticLate` | `#D97706` (`#FEF3C7`) | `bg-amber-600` / `tone: 'amber'` | Stripe kiri `3px` & status **Terlambat / Menunggu / Pantauan BK**. |
| `stripeOrange` | `#F97316` (`#FFF7ED`) | `bg-orange-500` / `bg-orange-50` | Stripe kiri `3px` metrik poin aktivitas/peringatan ringan. |
| `stripeRose` / `semanticAbsent` | `#E11D48` (`#FFE4E6`) | `bg-rose-600` / `bg-rose-50 text-rose-600` | Stripe kiri `3px` & status **Alpa / Ditolak / Kritis Panggilan BK**. |

### 1.2 Tipografi & Geometri Komponen (Anti-AI-Slop)
* **Font Utama:** `Instrument Sans` (mengikuti `app.css`) atau `Plus Jakarta Sans` / `Inter` (judul `SemiBold/Bold`, label seksi `11px Uppercase Tracking-Wider`).
* **Font Monospace:** `JetBrains Mono` (khusus `NISN`, `NIP`, jam tap gerbang `06:34:12 WIB`, kode mapel, dan UID RFID).
* **Radius Ketat & Presisi (`shadcn/forui` & `StatCard` style):** `8px` (`BorderRadius.circular(8)`) untuk kartu utama & input, `6px` untuk tombol & badge (hindari radius `20px–28px` yang terlalu bulat generik).
* **Left Accent Stripe (`StatCard` Pattern):** Kartu ringkasan statistik dan kartu notifikasi meminjam pola `StatCard.jsx` — kartu putih `#FFFFFF`, border `1px #E2E8F0`, dengan **garis vertikal `3px`** di sisi kiri berwarna sesuai status.
* **Elevasi Minimal:** Hindari shadow kabur berwarna (*colored glow*). Gunakan kontras permukaan `#F8FAFC` vs `#FFFFFF` + garis tepi `#E2E8F0`.

---

## 2. Panduan Layout Mobile

1. **Safe Area & Sticky Header:** Header kompak (`#044735` di Beranda / putih bersih dengan tombol back & title di sub-halaman).
2. **Child / Role Switcher Chip:** Pil kapsul di kanan atas App Bar beranda untuk mengganti anak (Wali dengan $\ge 2$ anak Putra/Putri) atau beralih peran (`Guru Mapel` ↔ `Wali Kelas` ↔ `Guru BK`).
3. **Status Card Hari Ini (Hero Banner):** Menampilkan status kehadiran anak/guru hari ini dengan warna semantik jelas (`Hadir 06:34 WIB`, `Terlambat +12 Mnt`, atau `Belum Tap Gerbang`) + tombol aksi kontekstual.
4. **Notification Cards (Inbox):** Setiap kartu notifikasi memiliki strip indikator warna di sisi kiri (`4px`), ikon kategori, timestamp WIB, ringkasan singkat, dan titik unread merah.

---

## 3. Prompt Layar Siap Pakai untuk Google Stitch (via MCP Antigravity)

Gunakan prompt di bawah ini satu per satu (atau sekaligus sebagai multi-screen flow) ketika meminta Antigravity men-generate UI di **Google Stitch**:

### Prompt 1 — Beranda Wali Murid (`WL-HOME-01`)
> *"Design a clean, modern Flutter mobile app home screen for parents of an Indonesian vocational high school ('E-SMK AMT Mobile'). Aesthetic: crisp white cards (`#FFFFFF`) on `#F8FAFC` canvas, `1px` `#E2E8F0` borders, dark emerald primary `#044735`, tabular numbers for attendance metrics. Top bar: school logo + child switcher pill dropdown showing `'Randi Pangalila (XII PPLG 1 • Putra)'` and notification bell with red unread dot (`3`). Hero status card in `#044735`: today's RFID gate status badge `'Hadir Tepat Waktu • 06:34 WIB'` at `'Gate Utama Putra #01'`, NISN `0081234567`, homeroom teacher name. Below it: 2x2 stat cards grid (Kehadiran `96.8%`, Terlambat `1x`, Poin Prestasi `+80`, Pelanggaran `0`). Next section: Horizontal quick actions (`Ajukan Izin`, `Jadwal Pelajaran`, `Lihat Nilai`, `Hubungi BK`). Bottom section: 3 latest school notifications (tap-in, mapel journal update, BK announcement). 5-tab bottom navigation bar: Beranda (active), Presensi, Notifikasi, Akademik, Profil."*

### Prompt 2 — Kotak Masuk Notifikasi & Detail Panggilan BK (`WL-NTF-01` & `WL-NTF-02`)
> *"Design a mobile notification inbox screen for 'E-SMK AMT Mobile' matching the `#044735` emerald & `#F8FAFC` clean academic design system. Include filter chips at the top (`Semua`, `Tap Gerbang`, `Terlambat/Alpa`, `Perizinan`, `Panggilan BK`). Show rich notification cards with a 4px colored left accent bar: 1) Red urgent card for 'Panggilan Resmi Guru BK — Alpa 3 Hari Berturut' with Counselor name, schedule date, and primary action button `'Konfirmasi Hadir'`; 2) Amber warning card for 'Terlambat Tap Gerbang (+12 Menit • 07:12 WIB)'; 3) Emerald card for 'Izin Sakit Disetujui Wali Kelas'; 4) Emerald card for 'Tap Masuk Tepat Waktu • 06:34 WIB'. Also show unread dot indicator and 'Tandai Semua Dibaca' action in header."*

### Prompt 3 — Riwayat Absensi (Gerbang & Mapel) + Pengajuan Izin (`WL-ATT-01` & `WL-PRM-01`)
> *"Design two clean mobile screens for parent attendance monitoring and leave submission: Screen A shows segmented toggle (`Tap Gerbang` | `Per Mapel`) + month filter (`Desember 2026`), compact monthly calendar grid with green/amber/red/blue status dots, summary strip (`21 Hadir • 1 Telat • 0 Izin • 0 Alpa`), and daily timeline list showing tap-in/tap-out timestamps in monospace (`06:34 - 15:12 WIB`) and gate name. Screen B is an 'Ajukan Izin Online' bottom-sheet/page with leave type selector (`Izin Sakit`, `Izin Keluarga`), date range picker, reason textarea, photo upload dropzone for doctor's note (`JPG/PNG max 2MB`), and status history timeline (`Dikirim` → `Ditinjau Wali Kelas` → `Disetujui & Sinkron Gerbang`)."*

### Prompt 4 — Nilai Akademik & Jadwal Pelajaran Siswa (`WL-AKD-01` & `WL-GRD-01`)
> *"Design a clean academic grades & schedule screen for a parent viewing their child's vocational school progress (`T.A. 2026/2027 • Semester Ganjil`). Top summary card: Semester GPA/Average score `89.4`, Rank/Competency badge `'Kompeten Sangat Baik — PPLG'`, and segmented tabs (`Nilai & Rapor` | `Jadwal KBM` | `Kalender PKL/Ujian`). Under 'Nilai & Rapor': clean subject cards (`Pemrograman Web & Mobile`, `Basis Data & Gim 2D`, `Matematika Terapan`) displaying Formatif, Praktik Lab, UTS, UAS scores in neat mini-columns and final predicate badge (`A` / `B+`). Clean white cards, 1px `#E2E8F0` borders, emerald `#044735` accents."*

### Prompt 5 — Dashboard Guru, Jurnal Mapel Mobile & Triage Guru BK (`GR-HOME-01`, `GR-JRN-03`, `GR-BK-01`)
> *"Design a mobile workspace for vocational school teachers and school counselors (Guru BK) in `#044735` emerald theme. Include top role-switcher chips (`Guru Mapel` | `Wali Kelas` | `Guru BK`). On the Guru BK tab: 3 compact KPI pills (`2 Kritis Alpa≥3`, `2 Pantauan Telat`, `94.2% Rata Hadir`), filter chips (`Semua`, `PPLG Putra`, `PPLG Putri`, `TBS Putri`), and priority student cards showing student name, NISN, rombel, `H/T/I/S/A` pill counts, consecutive alpha days (`3 hari`), red priority badge `'Perlu Panggilan BK'`, and quick CTA button `'Catat Tindak Lanjut & Kirim Notif Wali'`. Keep typography crisp, scannable, and mobile-first."*
