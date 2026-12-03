# E-SMK AMT Mobile (Flutter) — Dokumentasi Produk & UI Stitch

Folder ini berisi spesifikasi lengkap perancangan aplikasi mobile **Flutter** pendamping ekosistem **E-SMK AMT (`SMK Putra & Putri • PPLG & TBS`)** yang terhubung langsung dengan backend Laravel (`akademik_db` & `datacenter_db` SSO).

---

## Daftar Dokumen di Folder `docs/mobile/`

| Berkas | Tujuan Utama | Siap Dipakai Untuk |
| --- | --- | --- |
| **[mobile_ui_layout.jpg](./mobile_ui_layout.jpg)** | Gambar referensi visual *layouting* 4 layar inti mobile yang mengikuti warna & gaya komponen web E-SMK AMT. | Bahan referensi gambar ke **Google Stitch** & AI UI Builder. |
| **[master_prompt.md](./master_prompt.md)** | Paket siap *copy-paste*: daftar file yang dilampirkan, rekomendasi repo GitHub anti-AI-slop, **Master Prompt Stitch**, dan **Master Prompt Flutter**. | Eksekusi langsung pembuatan desain Stitch & kode Flutter. |
| **[menu_architecture.md](./menu_architecture.md)** | Peta lengkap seluruh menu, bottom navigation, sub-layar, deep-link notifikasi FCM, dan matriks hak akses **Wali Murid** vs **Guru / Wali Kelas / Guru BK**. | Arsitektur navigasi Flutter (`go_router`) & penentuan layar Stitch. |
| **[PRD.md](./PRD.md)** | *Product Requirements Document* lengkap: objektif bisnis, persona pengguna, fitur inti & lanjutan, user flow (Notif Tap, Izin, Nilai, Jurnal Guru, Triage BK), kontrak API, serta keamanan mobile. | Referensi tim Flutter, Backend API Laravel, dan QA. |
| **[design.md](./design.md)** | Spesifikasi *Design System* yang disinkronkan 1:1 dengan palet web (`#044735`, `#047857`, `#BEF264`, `#F8FAFC`, pola *3px left-stripe*) + prompt per layar Google Stitch. | Generasi desain UI mobile di **Google Stitch** lewat MCP Antigravity. |

---

## Alur Kerja Google Stitch + Google Antigravity via MCP

1. Aktifkan MCP **Google Stitch** pada `~/.gemini/config/mcp_config.json`.
2. Buka chat Antigravity, lalu referensi file di folder ini (contoh dengan `@`):
   * *"Baca `@docs/mobile/design.md` dan `@docs/mobile/menu_architecture.md`, lalu buatkan project baru di Google Stitch untuk aplikasi Flutter E-SMK AMT Mobile dengan layar Beranda Wali Murid, Kotak Masuk Notifikasi, Riwayat Absensi & Nilai, serta Dashboard Guru BK."*
3. Setelah layar selesai digenerate di Stitch, minta Antigravity menarik desain/kode UI-nya untuk dijadikan widget Flutter terstruktur.
