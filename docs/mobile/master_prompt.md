# Master Prompt & Referensi Anti-AI-Slop — E-SMK AMT Mobile (Flutter)

Dokumen ini berisi daftar file referensi, repositori GitHub profesional agar UI bebas dari tampilan *"AI slop"* (gradien ungu generik, glassmorphism berlebihan, radius terlalu bulat, dan shadow kabur), serta **Master Prompt siap *copy-paste*** untuk **Google Stitch (via MCP Antigravity)** maupun generator kode **Flutter**.

---

## 1. File yang Wajib Dilampirkan ke AI

Saat memulai sesi di Antigravity (atau AI coding agent lainnya), lampirkan file-file berikut dengan `@`:

1. **`@docs/mobile/mobile_ui_layout.jpg`** — Referensi visual *layouting* 4 layar utama, hierarki informasi, dan proporsi komponen. *(Catatan: abaikan teks placeholder/nomor kecil di gambar jika berbeda, dan selalu ikuti teks Indonesia baku di `menu_architecture.md` & `PRD.md`.)*
2. **`@docs/mobile/design.md`** — Spesifikasi Design Tokens yang disinkronkan 1:1 dengan palet web saat ini (`#044735`, `#047857`, `#BEF264`, `#F8FAFC`, border `#E2E8F0`, dan pola *3px left accent stripe*).
3. **`@docs/mobile/menu_architecture.md`** — Peta layar, nama menu persis, bottom navigation 5 tab, dan deep-link notifikasi FCM.
4. **`@docs/mobile/PRD.md`** — Kebutuhan fungsional, alur bisnis SMK Putra/Putri (`PPLG` & `TBS`), kontrak API Laravel, dan aturan keamanan mobile.
5. *(Opsional untuk referensi gaya web asli)*: **`@resources/js/layouts/AppLayout.jsx`**, **`@resources/js/components/common/StatCard.jsx`**, **`@resources/js/components/ui/Button.jsx`**.

---

## 2. Rekomendasi Repo GitHub Profesional (Anti-AI-Slop)

Agar tampilan Flutter benar-benar rapi seperti aplikasi *enterprise/shadcn* dan bukan desain AI generik:

### A. UI Component Library Flutter (Pengganti Material Default yang Monoton)
1. **`duobaseio/forui`** (`https://github.com/duobaseio/forui`, paket pub.dev: `forui`)
   * Library UI minimalis dan presisi untuk Flutter yang mengadopsi estetika bersih ala `shadcn/ui`: border tipis `1px`, sudut radius terkontrol, komponen kalender/form/dialog yang rapi, serta bebas ketergantungan desain Material generik.
2. **`nank1ro/flutter-shadcn-ui`** (`https://github.com/nank1ro/flutter-shadcn-ui`, paket pub.dev: `shadcn_ui`)
   * Port `shadcn/ui` ke Flutter dengan sistem tema/token yang ketat dan bahkan menyertakan AI agent skill (`shadcn-ui-flutter`).
3. **`sunarya-thito/shadcn_flutter`** (`https://github.com/sunarya-thito/shadcn_flutter`)
   * Ekosistem komponen Flutter independen lintas platform dengan kontrol ketat atas tipografi, spacing, dan tabel/daftar padat data.

### B. AI Agent Skills / Guardrails Khusus Anti-AI-Slop
1. **`pbakaus/impeccable`** (`https://github.com/pbakaus/impeccable`)
   * Berisi aturan/skill frontend design yang mengaudit dan melarang elemen *AI slop* (gradien indigo-ungu, kartu bertumpuk tanpa alasan, copy generik, dan warna neon).
2. **`nextlevelbuilder/ui-ux-pro-max-skill`** (`https://github.com/nextlevelbuilder/ui-ux-pro-max-skill`)
   * Skill UI/UX design intelligence untuk AI agent dengan aturan kontras, skala tipografi, dan komposisi mobile.
3. **`Vanszs/AntiSlopUI`** (`https://github.com/Vanszs/AntiSlopUI`) & **`LeoStehlik/no-slop-ui`** (`https://github.com/LeoStehlik/no-slop-ui`)
   * Kumpulan aturan `SKILL.md` / `.cursorrules` yang bisa langsung ditaruh di repo Flutter agar AI dilarang membuat *frosted glass* murahan atau *gradient cards*.

---

## 3. Master Prompt A — Untuk Google Stitch (via MCP Antigravity)

*Copy-paste prompt di bawah ini ke chat Antigravity setelah Google Stitch MCP terhubung:*

```text
Baca dan jadikan acuan utama seluruh file berikut:
- @docs/mobile/mobile_ui_layout.jpg (acuan komposisi layout visual dan struktur kartu)
- @docs/mobile/design.md (design tokens warna & tipografi)
- @docs/mobile/menu_architecture.md (daftar layar & teks menu resmi Bahasa Indonesia)
- @docs/mobile/PRD.md (konteks fitur & logika aplikasi SMK)

Gunakan Google Stitch MCP untuk membuat project baru bernama "E-SMK AMT Mobile" (khusus SMK Putra & Putri, jurusan PPLG & TBS) dan generate layar mobile resolusi 390x844px dengan aturan DESAIN KETAT (STRICT ANTI-AI-SLOP):

1. PALET WARNA WAJIB (SAMA PERSIS DENGAN WEB ADMIN SAAT INI):
   - Background Canvas: #F8FAFC (Slate-50)
   - Header App Bar / Banner Hero: #044735 (Dark Emerald)
   - Primary CTA Button: #047857 (Emerald-700) dengan teks putih
   - Active Highlight di atas #044735: #BEF264 (Lime-300 tipis sebagai garis bawah tab / dot aktif)
   - Permukaan Kartu: #FFFFFF dengan border 1px solid #E2E8F0 (tanpa drop-shadow tebal atau glow)
   - Pola Stat & Notif Card: wajib meniru pola StatCard web (garis vertikal solid 3px di sisi kiri kartu: #10B981 Hadir/Aman, #3B82F6 Izin/Info, #D97706 Terlambat/Pantauan BK, #E11D48 Alpa/Panggilan BK Kritis)
   - Tipografi: Instrument Sans / Plus Jakarta Sans (#0F172A judul, #64748B label), plus JetBrains Mono untuk NISN, NIP, dan jam tap (contoh: 06:34:12 WIB).

2. LARANGAN KERAS (ANTI-AI-SLOP):
   - DILARANG memakai gradien ungu/biru/indigo, frosted glass/glassmorphism, sudut kartu terlalu bulat (>12px), atau kartu bertumpuk berlapis tanpa fungsi.
   - DILARANG menggunakan teks placeholder Latin atau angka acak; gunakan seluruh label Bahasa Indonesia baku sesuai menu_architecture.md (contoh: "Randi Pangalila • XII PPLG 1 Putra", "NISN 0081234567", "Gate Utama Putra #01").

3. LAYAR YANG HARUS DIGENERATE SECARA KONSISTEN:
   - Screen 1 (WL-HOME-01): Beranda Wali Murid (Header #044735 + Child Switcher Pill + Bell Badge, Hero Card Kehadiran Hari Ini, Grid 2x2 StatCard dengan 3px left-stripe, 4 Quick Action Buttons, 3 Notifikasi Terbaru, Bottom Navigation 5 Tab: Beranda, Presensi, Notifikasi, Akademik, Profil).
   - Screen 2 (WL-NTF-01 & WL-NTF-02): Kotak Masuk Notifikasi Real-Time & Detail Panggilan BK (Filter Chips, kartu notifikasi dengan 3px colored left-stripe, tombol CTA "Konfirmasi Hadir").
   - Screen 3 (WL-ATT-01 & WL-PRM-01): Riwayat Presensi Gerbang & Per Mapel + Form Pengajuan Izin Online (Segmented control, Kalender Desember 2026 dengan titik status presensi, timeline tap monospace, tombol "Ajukan Izin Online" + bottom sheet unggah surat).
   - Screen 4 (WL-AKD-01 & WL-GRD-01): Jadwal KBM Mingguan, Kalender PKL/Ujian & Rekap Nilai Sumatif/Praktik Kejuruan PPLG/TBS.
   - Screen 5 (GR-HOME-01, GR-JRN-03 & GR-BK-01): Workspace Guru & Triage BK (Header #044735 dengan Role Switcher Guru Mapel / Wali Kelas / Guru BK berindikator #BEF264, 3 KPI Card 3px left-stripe, kartu prioritas siswa kritis "Alpa >= 3 Hari" beserta H/T/I/S/A pills dan tombol "Catat Tindak Lanjut & Kirim Notif Wali", serta form Jurnal P1-P16 dengan tombol "Tarik Status Gerbang & Izin").
```

---

## 4. Master Prompt B — Untuk Generate Project Flutter (Setelah Desain Stitch Siap)

*Copy-paste prompt ini saat mulai membangun kode Flutter (`lib/`) agar struktur kode dan UI presisi mengikuti desain Stitch & repo profesional:*

```text
Berdasarkan desain yang sudah digenerate di Google Stitch dan spesifikasi di:
- @docs/mobile/mobile_ui_layout.jpg
- @docs/mobile/design.md
- @docs/mobile/menu_architecture.md
- @docs/mobile/PRD.md

Bangun struktur UI Flutter 3.x yang bersih, modular, dan bebas AI slop dengan aturan berikut:

1. DESIGN SYSTEM & PACKAGE:
   - Gunakan `forui` (duobaseio/forui) atau komponen custom di atas ThemeData Material 3 dengan radius ketat (8px kartu, 6px tombol/badge) dan border `1px #E2E8F0` (tanpa elevation shadow berlebihan).
   - Pisahkan seluruh token warna, jarak, dan tipografi ke `lib/core/theme/`:
     * `app_colors.dart` (semua hex persis dari design.md: #044735, #047857, #BEF264, #F8FAFC, #FFFFFF, #E2E8F0, #0F172A, #64748B, #10B981, #3B82F6, #D97706, #E11D48)
     * `app_typography.dart` (Plus Jakarta Sans / Instrument Sans + JetBrains Mono tabularFigures untuk jam WIB & NISN)
     * `app_spacing.dart` (kelipatan grid 4dp/8dp yang konsisten)
   - Buat komponen reusable `StatStripeCard` (kartu putih border 1px `#E2E8F0` dengan garis vertikal 3px di sisi kiri), meniru langsung `StatCard.jsx` dari versi web.

2. ARSITEKTUR CODE (FEATURE-FIRST):
   - Gunakan `go_router` dengan route terpisah untuk `/wali/*` dan `/guru/*`, serta deep-link handler dari payload notifikasi FCM (`TAP_IN`, `LATE`, `ABSENT`, `PERMISSION_DECISION`, `BK_FOLLOW_UP`, `PERMISSION_SUBMITTED`, `BK_RISK_ALERT`).
   - Pastikan seluruh aksi mutasi (`Ajukan Izin`, `Approve/Tolak`, `Finalisasi Jurnal`, `Simpan Tindak Lanjut BK`) memakai loading lock + `idempotency_key` UUID dan token disimpan di `flutter_secure_storage`.
   - Tidak boleh ada hardcode warna atau padding acak di dalam widget halaman; semua wajib memanggil token dari `lib/core/theme/`.

Mulai dengan membuatkan:
1) `lib/core/theme/` (`app_colors.dart`, `app_typography.dart`, `app_spacing.dart`, `app_theme.dart`)
2) `lib/core/widgets/stat_stripe_card.dart` & `notification_stripe_card.dart`
3) Halaman `WL-HOME-01`, `WL-NTF-01`, `WL-ATT-01`, dan `GR-BK-01` yang rapi dan siap diuji dengan `flutter analyze`.
```
