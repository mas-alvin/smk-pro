# Aturan Pengembangan & Migrasi Frontend React JS (`smk-pro`)

Dokumen ini adalah **aturan wajib (Single Source of Truth)** yang harus dibaca dan dipatuhi oleh AI maupun developer sebelum merencanakan, membuat, mengubah, atau memigrasikan fitur dari Blade ke **React JS** di proyek `smk-pro`.

---

## 1\. Prinsip Anti-Halusinasi & Akurasi Fakta

1.  **Dilarang Mengarang (Zero Assumption)**:
    *   Sebelum mengimpor library, menulis komponen, atau memanggil endpoint API, **wajib memeriksa file aktual terlebih dahulu**:
        *   Dependensi JS: baca `package.json` untuk memastikan nama package dan versi mayor yang terpasang.
        *   Dependensi PHP/Laravel: baca `composer.json` atau jalankan `composer show --direct`.
        *   Rute & Endpoint Backend: cek `routes/web.php`, `routes/api.php`, atau `php artisan route:list`.
        *   Schema & Kontrak Data: cek Controller, FormRequest, API Resource, dan migrasi/tabel database sebelum menentukan nama field pada frontend.
2.  **Dilarang Memalsukan Hasil Verifikasi**:
    *   Hanya sebutkan nama file, komponen, action Redux, endpoint, dan hasil build/test yang benar-benar sudah dilihat atau dijalankan setelah perubahan terakhir.
    *   Jika suatu package (misalnya React, Redux, Lucide, Toastify, atau TanStack) belum terpasang di `package.json`, wajib melaporkan statusnya dengan jujur atau menginstalnya setelah persetujuan user — **dilarang menganggap package sudah tersedia tanpa bukti di** `**package.json**`.

---

## 2\. Aturan Ketat Pengambilan & Struktur Data (Minimal & Tepat Guna)

1.  **Ambil Hanya Data yang Diperlukan (Projection-First)**:
    *   Setiap request API, Redux thunk/query, atau props komponen React **hanya boleh mengambil field yang benar-benar dirender dan dibutuhkan** oleh halaman/komponen tersebut.
    *   Dilarang melakukan _over-fetching_ (mengambil seluruh kolom tabel, seluruh relasi Eloquent, atau field sensitif seperti password hash/token/internal metadata) apabila UI hanya membutuhkan sebagian field.
2.  **Kontrak Field Tunggal Backend ↔ Frontend**:
    *   Nama properti state, kolom TanStack Table (`accessorKey` / `accessorFn`), dan payload form Redux harus **100% cocok** dengan nama field pada API Resource / Response JSON backend.
    *   Dilarang mengganti atau mengarang nama field baru di frontend tanpa memperbarui/memverifikasi kontrak backend terlebih dahulu.
3.  **Standar Respons Konsisten**:
    *   Untuk data tabel, endpoint wajib mengembalikan struktur yang eksplisit memuat `data` (array baris yang dibutuhkan) serta metadata paginasi/ringkasan jika memakai server-side pagination/filtering.

---

## 3\. Tech Stack Frontend Wajib (React JS)

Seluruh migrasi halaman dari Blade (`resources/views/**/*.blade.php`) ke React JS wajib menggunakan stack berikut dan **tidak boleh mencampur dengan library kompetitor**:

| Kebutuhan | Library Wajib | Larangan |
| --- | --- | --- |
| **UI Library** | **React JS** (`react`, `react-dom`) | Dilarang mencampur dengan Blade inline Alpine.js (`x-data`) pada komponen yang sudah dimigrasikan ke React |
| **Table & Data Grid** | **TanStack Table** (`@tanstack/react-table`) | Dilarang membuat `<table>` HTML manual di luar komponen standar TanStack Table |
| **Chart & Visualisasi** | **TanStack Chart** (atau wrapper resmi TanStack Chart yang ditetapkan proyek) | Dilarang mengganti grafik ke library lain (Chart.js manual/ApexCharts/SVG chart buatan sendiri) |
| **State Management** | **Redux** (`@reduxjs/toolkit` + `react-redux`) | Dilarang mengganti dengan Zustand, Jotai, Context API kompleks untuk state global aplikasi |
| **Ikon** | **Lucide React** (`lucide-react`) | Dilarang menulis `<svg>` path inline manual untuk ikon UI atau mengimpor Heroicons/FontAwesome |
| **Notifikasi / Toast** | **React Toastify** (`react-toastify`) | Dilarang menggunakan `alert()`, `confirm()`, atau `window.showToast` DOM manual |
| **Styling** | **Tailwind CSS** (mengikuti tokens proyek `smk-pro`) | Dilarang menyisipkan CSS framework lain (Bootstrap, MUI, AntD styling override) |

---

## 4\. Aturan Mutlak Komponen TanStack (Table, Chart & Ekosistem)

> **ATURAN KERAS — LAYOUT BAWAAN TANSTACK TIDAK BOLEH DIUBAH**

1.  **Gunakan Struktur & Layout Asli Komponen TanStack Proyek**:
    *   Proyek harus menyediakan komponen wrapper standar (misalnya `DataTable` berbasis `@tanstack/react-table` dan komponen `Chart` berbasis TanStack Chart).
    *   **Dilarang mengubah struktur DOM/layouting standar komponen TanStack tersebut** di level halaman (misalnya memindahkan posisi toolbar, mengubah tata letak header tabel, membongkar mekanisme sorting/pagination bawaan wrapper, atau mengganti table body menjadi card grid custom yang menghilangkan struktur TanStack Table).
2.  **Lifecycle TanStack Wajib Utuh**:
    *   Seluruh tabel wajib dijalankan melalui instance `useReactTable` (`getCoreRowModel`, `getFilteredRowModel`, `getSortedRowModel`, `getPaginationRowModel`) dengan rendering resmi `flexRender(...)` untuk header (`table.getHeaderGroups()`) dan sel (`row.getVisibleCells()`).
    *   Seluruh definisi kolom wajib ditulis eksplisit menggunakan `createColumnHelper()` atau array `ColumnDef[]` yang bersih dan typed/terdokumentasi.
    *   Sorting, filtering, pencarian, dan paginasi (`Sebelumnya` / `Selanjutnya`, jumlah entri, ukuran halaman) **wajib menggunakan API resmi TanStack Table**, bukan manipulasi array/DOM manual di luar tabel.
3.  **TanStack Chart**:
    *   Grafik/statistik visualisasi data wajib menggunakan komponen/konfigurasi standar TanStack Chart milik proyek dengan data yang dipetakan minimal sesuai kebutuhan seri/sumbu grafik.
    *   Dilarang mengubah layout wadah chart atau mengganti komponen chart dengan markup SVG statis.
4.  **Ekosistem TanStack Tambahan (Jika Digunakan)**:
    *   Apabila proyek memakai `@tanstack/react-query` atau `@tanstack/react-router`, seluruh fetching/caching atau routing harus mengikuti pola tunggal proyek tanpa menduplikasi state cache secara manual di Redux.

---

## 5\. Aturan State Management dengan Redux

1.  **Pemisahan Tanggung Jawab State**:
    *   **Redux Store (**`**store/index.js**` **+** `**slices/**`**)** digunakan untuk:
        *   Identitas pengguna login, token/session, lembaga aktif, dan multi-role RBAC (dari Data Center/Core).
        *   State global UI (status sidebar collapsed/mobile drawer, filter kampus aktif `Semua Kampus / Putra / Putri`).
        *   State data terpusat/transaksi lintas halaman atau entitas utama (Akademik, Presensi, Kesiswaan, RFID Gate) sesuai arsitektur slice proyek.
    *   `**useState**` **Lokal React** hanya diperbolehkan untuk:
        *   State UI sementara yang murni lokal di satu komponen (misalnya visibility modal lokal atau nilai input sementara sebelum dispatch ke Redux).
2.  **Kewajiban RTK Patterns**:
    *   Gunakan `createSlice` dan `createAsyncThunk` (atau RTK Query jika diaktifkan di store) secara konsisten.
    *   Dilarang melakukan mutasi state di luar Immer reducer RTK dan dilarang melakukan `fetch`/`axios` langsung secara liar di dalam JSX render.
    *   Gunakan selector (`useSelector`) yang terfokus agar komponen hanya re-render pada slice/field yang diperlukan.

---

## 6\. Aturan Ikon (`lucide-react`) & Notifikasi (`react-toastify`)

1.  **Ikon dengan** `**lucide-react**`:
    *   Setiap tombol aksi, menu sidebar, breadcrumb, input search, indikator status, dan `<StatCard>` wajib mengimpor ikon dari `lucide-react` (contoh: `import { Users, Calendar, ShieldCheck, ScanLine } from 'lucide-react'`).
    *   Dilarang menulis blok `<svg><path d="..." /></svg>` inline untuk ikon UI. Satu-satunya pengecualian adalah logo resmi lembaga (`public/images/logo-almujtama.png`).
    *   Gunakan ukuran konsisten Tailwind (`w-4 h-4` untuk sidebar/tombol/input, `w-5 h-5` untuk `StatCard`).
2.  **Notifikasi dengan** `**react-toastify**`:
    *   `<ToastContainer />` dipasang **hanya satu kali** di root aplikasi React.
    *   Seluruh feedback sukses, error validasi, peringatan debounce RFID, penarikan data tap gerbang, atau perubahan jadwal presensi wajib memanggil API `toast`:
        *   `toast.success(...)` untuk aksi berhasil tersimpan/tersinkron.
        *   `toast.error(...)` untuk kegagalan API, kartu diblokir, atau tap sebelum jam minimal check-in.
        *   `toast.warning(...)` untuk peringatan keterlambatan atau batas mendekati cutoff.
        *   `toast.info(...)` untuk informasi sinkronisasi.

---

## 7\. Standar Konsistensi Layout & UX Proyek `smk-pro`

Selama dan sesudah migrasi ke React JS, seluruh aturan UX yang sudah disepakati pada proyek tetap berlaku mutlak:

1.  **Komponen** `**PageHeader**` **Bersih**:
    *   Bagian kanan header halaman (`PageHeader`) **dilarang berisi tombol aksi maupun dropdown** `**"Lainnya"**`.
    *   Seluruh tombol aksi (`+ Tambah ...`, `Simpan`, `Sinkron`, `Mode Layar Penuh`, dll.) wajib diletakkan di dalam **Card utama / toolbar DataTable**.
2.  **Kartu Statistik (**`**StatCard**`**)**:
    *   Semua angka ringkasan KPI wajib menggunakan satu komponen `<StatCard />` seragam (aksen garis vertikal `3px` di sisi kiri, ikon dari `lucide-react`, nilai, unit opsional, dan subjudul).
3.  **Submenu Tanpa Tab Garis Bawah**:
    *   Halaman turunan navigasi sidebar tidak boleh menambahkan strip tab underline tambahan di bawah `PageHeader`. Gunakan komponen switcher/filter yang sesuai aturan proyek.
4.  **Responsif Mobile-First**:
    *   Grid statistik, form modal, tombol filter, dan terminal scanner wajib responsif mulai dari breakpoint mobile (`grid-cols-1`) hingga tablet (`sm:`/`md:`) dan desktop (`lg:`/`xl:`).
5.  **Integritas UI Terkonsolidasi (**`**smk-pro**`**)**:
    *   Seluruh modul tergabung dalam **satu aplikasi terpadu** (Akademik + Civitas + Kesiswaan + Presensi Terpadu + Pengaturan Pusat):
        *   **Akademik**: Jadwal Pelajaran, Kelas & Rombel, Mata Pelajaran, serta **Kalender Akademik** (mendukung rentang tanggal dan target sasaran: `Semua Kelas`, `Jurusan Tertentu`, `Tingkat Kelas`, atau `Rombel Spesifik` seperti PKL/Magang).
        *   **Civitas**: Direktori Siswa, Kartu RFID, Mutasi & Alumni, Direktori Guru, Penugasan Kampus (Multi-Lokasi), Wali Kelas & BK, Staf.
        *   **Kesiswaan**: E-Perizinan & Tugas Luar, **Prestasi & Pelanggaran Berbasis Poin** (`+ Poin` prestasi, `- Poin` pelanggaran, rekap skor poin siswa, katalog bobot poin), Pelanggaran & Takzir, Asrama & Kos.
        *   **Presensi Terpadu**:
            *   Monitoring Presensi, Presensi Siswa, Presensi Guru & Staf Multi-Lokasi.
            *   **Absensi & Jurnal Mata Pelajaran** (drill-down 3 level: Daftar Mapel → Matriks 16 Pertemuan `P1..P16` → Detail Pertemuan dengan penarikan tap gerbang & otomatis `Alpa` jika belum tap).
            *   **Presensi RFID Gerbang** (scan reader USB/TCP, validasi jam check-in/out, proteksi debounce 15 detik, input manual darurat, mode layar penuh) & Terminal Gerbang.
            *   **Jadwal Presensi** (jam minimal buka check-in, jam masuk normal, batas maksimal check-in dengan status _Terlambat_, serta jam minimal & maksimal check-out).
            *   **Presensi Otomatis** (khusus siswa piket dapur/pesantren/tugas khusus dengan pilihan nama siswa, kejadian, hari berlaku, serta rentang tanggal — bila tanggal dikosongkan maka berlaku **Terus-Menerus**).
            *   **Notifikasi Wali & Pesan** (WhatsApp Gateway + Aplikasi Pesan & Portal Wali Murid Mandiri).
        *   **Pengaturan & Otorisasi Pusat**: Lembaga & Unit, RBAC Pusat (penugasan multi-role lintas modul untuk satu akun), Pengaturan Sistem.

---

## 8\. Checklist AI Sebelum & Sesudah Menulis Kode

### Sebelum Menulis Kode:

*   Sudah membaca `aturan.md`, `package.json`, dan struktur rute/controller terkait.
*   Sudah memastikan field data yang diambil di Redux/TanStack cocok dengan kontrak data nyata dan hanya mengambil kolom yang dipakai di UI.
*   Sudah memastikan semua ikon berasal dari `lucide-react`, toast dari `react-toastify`, state global dari Redux, dan tabel/chart memakai wrapper standar TanStack tanpa mengubah layout aslinya.

### Sesudah Menulis Kode:

*   Jalankan build frontend (`npm run build`) dan pastikan tidak ada error bundling/import/syntax.
*   Jalankan linter/typecheck proyek jika tersedia di `package.json`.
*   Jika ada perubahan backend Laravel, jalankan `php -l`, `./vendor/bin/pint --dirty --format agent`, dan `php artisan test --compact`.
*   Verifikasi tampilan di viewport desktop dan mobile tanpa overflow horizontal dan tanpa console error.