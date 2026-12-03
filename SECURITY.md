# Security Engineering Standard — E-SMK AMT Pro (React + Inertia + Redux)

Dokumen ini menjadi pedoman wajib setiap pengembangan fitur React JS agar aman dari kerentanan aplikasi web modern. Seluruh helper keamanan tersedia di `resources/js/utils/security.js` dan wajib dipakai pada komponen, form, tabel ekspor, dan manajemen state Redux.

---

## 1. Perlindungan Race Condition & TOCTOU (Double-Submit / Concurrent Mutation)
- **Mutex Lock pada Aksi Mutasi (`useActionLock`)**: Setiap handler submit form, aksi persetujuan (approve/reject), promosi kenaikan kelas, atau toggle status kritis harus membungkus eksekusi dengan `runLocked(fn)` dari `useActionLock()` agar klik ganda beruntun atau event cepat tidak memicu mutasi ganda (*double-entry*) atau status inkonsisten.
- **State Reducer Murni (Functional & Immutable Updates)**: Dilarang membaca snapshot state lama dalam callback asynchronous. Gunakan `setState((prev) => ...)` atau reducer Redux Toolkit (`Immer`) untuk menjamin konsistensi state saat terjadi update berurutan.
- **Pembatalan Request Usang (`AbortController` & Sequence Guard)**: Jika melakukan `fetch` / permintaan asinkron, gunakan `AbortController` pada cleanup `useEffect` dan cek token urutan (*request ID*) agar respons lambat tidak menimpa state yang lebih baru.
- **Atomic State Transition**: Transisi eksklusif (mis. aktivasi 1 Tahun Ajaran aktif) dilakukan dalam satu reducer atomik (`activateAcademicYear`) sehingga tidak pernah ada dua entitas aktif bersamaan.

## 2. Pencegahan Cross-Site Scripting (XSS) & Unsafe DOM Sinks
- **Larangan HTML Injection**: Dilarang keras memakai `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write()`, `eval()`, atau `new Function()`.
- **Validasi URL & Protocol Allowlist (`isSafeHref`)**: Seluruh link dinamis wajib lolos pengecekan `isSafeHref` (hanya mengizinkan jalur relatif `/`, `http:`, `https:`) — menolak skema `javascript:`, `vbscript:`, dan `data:text/html`.
- **Sanitasi Teks Input (`sanitizeText`, `sanitizeCode`)**: Bersihkan karakter kontrol ASCII (`\u0000-\u001F\u007F`), potong panjang maksimum (`maxLength`), dan normalisasi spasi sebelum menyimpan ke Redux state.

## 3. Perlindungan File Upload & Avatar Preview (`validateImageFile`)
- **Strict MIME Allowlist**: Hanya terima `image/jpeg`, `image/png`, dan `image/webp`. Tolak SVG (`image/svg+xml`) karena dapat menyisipkan skrip eksekusi (`<script>`/`onload`).
- **Batas Ukuran File**: Maksimal `2 MB` per berkas agar browser terhindar dari kelelahan memori saat pratinjau `FileReader`.
- **Verifikasi Data URL (`isSafeImageDataUrl`)**: Hanya render gambar jika prefix sesuai `data:image/(jpeg|png|webp);base64,...` atau path aman `/...`.

## 4. Pencegahan CSV / Spreadsheet Formula Injection (CWE-1236)
- **Netralisasi Sel Ekspor (`sanitizeCsvCell`)**: Pada ekspor `.csv` di `DataTable.jsx`, setiap nilai yang diawali karakter eksekusi spreadsheet (`=`, `+`, `-`, `@`, `\t`, `\r`) wajib diawali tanda petik tunggal (`'`) sebelum dilakukan CSV-quoting agar Excel/LibreOffice tidak mengeksekusi rumus berbahaya.

## 5. Pencegahan Prototype Pollution & Mass Assignment Client-Side
- **Allowlist Field (`pickAllowedFields`)**: Dilarang melakukan *object spread* membabi-buta dari objek input eksternal/tidak terpercaya ke state atau objek konfigurasi tanpa menyaring properti yang diizinkan dan mengabaikan kunci `__proto__`, `constructor`, serta `prototype`.

## 6. Validasi Batas Numerik & Integritas State Klien
- **Clamping Nilai Numerik (`clampNumber`)**: Seluruh nilai numerik (poin prestasi, poin pelanggaran, JP/jam pelajaran, kapasitas rombel) harus dibatasi rentang minimum–maksimumnya untuk mencegah angka negatif atau overflow logika perhitungan.
- **Strict Client State Isolation**: Data operasional aplikasi disimpan murni di React state / Redux Toolkit (`resources/js/store/slices/*`) tanpa menyisipkan kredensial rahasia, private API key, atau token sensitif ke dalam bundle JS maupun `localStorage`.

## 7. Kontrol Keamanan Lapisan Host / HTTP Headers
- Pertahankan header keamanan respons pada middleware/server (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Content-Security-Policy` jika diaktifkan pada proxy produksi) serta proteksi CSRF bawaan Laravel/Inertia untuk setiap mutasi API di masa mendatang.

## 8. Efisiensi Query, Paginasi, Client Cache & Skeleton Loading UX
Seluruh halaman daftar dan master data wajib menerapkan 4 aturan performa dan keamanan payload berikut:
1. **Seleksi Kolom Penting Saja (*Strict Column Projection / No `SELECT *`*)**: Query database pada endpoint list/API wajib memproyeksikan hanya kolom yang benar-benar ditampilkan di UI melalui `->select([...])` (misalnya `id`, `uuid`, `name`, `start_date`, `end_date`, `is_active`, `status`). **Dilarang** melakukan `SELECT *` agar kolom internal/berat (`notes`, metadata panjang, atau audit log) tidak bocor atau membebani payload jaringan.
2. **Wajib Paginasi Server-Side (*No Unbounded Fetch*)**: Dilarang keras mengambil seluruh data sekaligus (`Model::all()` atau `->get()` tanpa batas). Seluruh tabel/list master maupun transaksi wajib dibagi menggunakan paginasi server (`->paginate($perPage)` dengan batas `per_page` terklamp `5..50`).
3. **Dilarang Memuat Ulang Data yang Sudah Diambil (*Client-Side Page & Detail Cache*)**:
   - Setiap halaman/kombinasi filter (`page`, `per_page`, `status`, `search`) yang sudah pernah berhasil di-fetch wajib disimpan pada cache klien (Redux/Memory Map). Ketika pengguna kembali ke halaman atau filter yang sudah ada di cache, aplikasi wajib merender dari cache tanpa melakukan HTTP request ulang.
   - **Delta / Lazy-Column Fetch untuk Detail & Edit (Anti-Duplicate Column Fetch)**: Ketika membuka modal Edit/Detail untuk baris yang data utamanya sudah ada di state klien, backend **hanya boleh mengambil kolom tambahan yang belum dimuat di list** (misalnya hanya `id` dan `notes`), **dilarang** mengambil kembali kolom yang sudah ada di state. Data tambahan tersebut wajib langsung disimpan ke state klien agar buka-tutup modal Edit pada baris yang sama **tidak melakukan request ke server lagi**.
   - **In-Place Cache Patching Saat Mutasi**: Setelah `Create`, `Update`, `Activate`, atau `Delete` sukses, state & cache klien diperbarui langsung (*in-place*) dengan hasil mutasi (termasuk menyimpan nilai `notes` terbaru ke state) tanpa menghapus cache detail baris lain yang tidak berubah.
   - **In-Flight Deduplication**: Gunakan *request lock* / `AbortController` agar klik cepat atau buka-tutup modal berturut-turut tidak mengirim request ganda untuk ID yang sama.
4. **Animasi Skeleton Saat Proses Load**: Saat pengambilan data sedang berlangsung (`isLoading === true`), tabel dan kartu ringkasan wajib menampilkan **animasi skeleton** (`animate-pulse`) yang menyerupai kerangka baris/kolom data, bukan layar kosong atau teks polos.
5. **Persistensi Pengaturan Kolom Tabel yang Aman**: Pengaturan visibilitas kolom (`DataTable`) dapat disimpan secara lokal (`localStorage` per `preferenceKey`) khusus untuk peta boolean nama kolom yang valid (`pickAllowedFields`), tanpa pernah menyimpan data bisnis sensitif atau token.

## 9. Arsitektur Backend Berlapis (*Layered Service Architecture*)
- **Pemisahan Tanggung Jawab (*Thin Controller, Fat Service*)**:
  - **Controller (`app/Http/Controllers/*`)** hanya bertugas sebagai lapisan HTTP: menerima request tervalidasi (`FormRequest`), memanggil method pada Service terkait, dan mengembalikan response (`Inertia::render`, `JsonResponse`, atau Eloquent `JsonResource`).
  - **Service Layer (`app/Services/*Service.php`)** wajib menampung seluruh logika bisnis, transaksi atomik (`DB::transaction()`), query selektif (`->select([...])`), paginasi (`->paginate()`), serta aturan validasi domain (misal melarang hapus tahun ajaran aktif).
  - **Dilarang** menuliskan query database atau `DB::transaction()` secara langsung di dalam Controller.

---

### Checklist Review Kode sebelum Merge
1. Apakah tombol/submit kritikal dilindungi `useActionLock()`?
2. Apakah ekspor CSV melewati `sanitizeCsvCell()`?
3. Apakah unggah foto divalidasi `validateImageFile()` tanpa menerima SVG?
4. Apakah semua teks input melewati `sanitizeText()` dan angka melewati `clampNumber()`?
5. Apakah tidak ada `dangerouslySetInnerHTML`, `eval`, atau URL `javascript:`?
6. Apakah endpoint list memakai `->select([...])` (bukan `SELECT *`) dan `->paginate()` (bukan `get()`/`all()`)?
7. Apakah endpoint detail/edit hanya mengambil kolom tambahan yang belum ada di state klien, dan menyimpannya ke state agar buka-tutup modal tidak me-request ulang?
8. Apakah halaman list & detail memakai cache klien tanpa *refetch* berulang dan menampilkan **animasi skeleton** selama loading?
9. Apakah seluruh logika bisnis & query database dipisahkan ke `app/Services/*Service.php` sehingga Controller hanya mengurus Request/Response?
