<x-app-shell
    title="Prestasi & Pelanggaran"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Prestasi & Pelanggaran'],
    ]"
>
    <div x-data="{ viewMode: 'riwayat', showPrestasiModal: false, showPelanggaranModal: false }" @close-prestasi-modals.window="showPrestasiModal = false; showPelanggaranModal = false" class="space-y-6">
        <x-page-header
            variant="list"
            title="Prestasi & Pelanggaran Siswa"
            description="Pencatatan poin prestasi (+) dan poin pelanggaran (-) terintegrasi catatan kehadiran, pembinaan BK, serta rekap poin siswa."
        />

        <!-- 4 KPI Stat Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="CATATAN PRESTASI (+ POIN)" value="24" unit="Prestasi" subtitle="+640 Poin Apresiasi" color="emerald" valueSelector="poin-prestasi">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
            </x-stat-card>
            <x-stat-card title="CATATAN PELANGGARAN (- POIN)" value="18" unit="Kasus" subtitle="-285 Poin Kedisiplinan" color="orange" valueSelector="poin-pelanggaran">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </x-stat-card>
            <x-stat-card title="POIN PRESTASI TERTINGGI" value="+95" unit="Poin" subtitle="Muhammad Zaky (XII RPL 1)" color="blue">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="AMBANG PANGGILAN WALI" value="-50" unit="Poin" subtitle="Otomatis notifikasi Guru BK" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </x-stat-card>
        </div>

        <!-- Mode Switcher Pills + Aksi di Dalam Card -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
                <button type="button" @click="viewMode = 'riwayat'" :class="viewMode === 'riwayat' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'" class="px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer transition-colors">
                    Riwayat Prestasi &amp; Pelanggaran
                </button>
                <button type="button" @click="viewMode = 'rekap'" :class="viewMode === 'rekap' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'" class="px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer transition-colors">
                    Rekap Poin per Siswa
                </button>
                <button type="button" @click="viewMode = 'katalog'" :class="viewMode === 'katalog' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'" class="px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer transition-colors">
                    Katalog Bobot Poin
                </button>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <button type="button" @click="showPrestasiModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer">
                    + Catat Prestasi (+ Poin)
                </button>
                <button type="button" @click="showPelanggaranModal = true" class="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer">
                    + Catat Pelanggaran (- Poin)
                </button>
            </div>
        </div>

        <!-- Panel 1: Riwayat Prestasi & Pelanggaran (Static HTML Table) -->
        <div x-show="viewMode === 'riwayat'" id="prestasi-static-table" data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Log Poin Prestasi &amp; Pelanggaran Siswa</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Prestasi menambah kredit poin (+), sedangkan pelanggaran mengurangi poin kedisiplinan (-).</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                    <input type="text" data-static-search placeholder="Cari nama siswa, poin, kasus..." class="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-xs w-full sm:w-48">
                    <select data-static-filter="kind" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Jenis</option>
                        <option value="PRESTASI">Prestasi (+)</option>
                        <option value="PELANGGARAN">Pelanggaran (-)</option>
                    </select>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Siswa &amp; Kelas</th>
                            <th class="px-5 py-3">Jenis</th>
                            <th class="px-5 py-3">Deskripsi Prestasi / Pelanggaran</th>
                            <th class="px-5 py-3">Bobot Poin</th>
                            <th class="px-5 py-3">Pencatat / Pembina</th>
                            <th class="px-5 py-3">Tanggal</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-kind="PRESTASI" data-class="XII RPL 1" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Muhammad Zaky Al-Faruq</div><div class="text-[11px] text-slate-400">XII RPL 1 &bull; Kampus Putra</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">PRESTASI</span></td>
                            <td class="px-5 py-3.5 text-slate-800 font-medium">Juara 1 LKS SMK Provinsi Jatim (Web Technologies)</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-emerald-700">+50 Poin</td>
                            <td class="px-5 py-3.5 text-[11px]">Ahmad Fauzi, S.Kom</td>
                            <td class="px-5 py-3.5 text-[11px]">01 Des 2026</td>
                        </tr>
                        <tr data-static-row data-kind="PRESTASI" data-class="XI TB 1" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Siti Nurhaliza</div><div class="text-[11px] text-slate-400">XI TB 1 &bull; Kampus Putri</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">PRESTASI</span></td>
                            <td class="px-5 py-3.5 text-slate-800 font-medium">Tasmi' Hafalan Al-Qur'an 5 Juz (Asrama Putri)</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-emerald-700">+40 Poin</td>
                            <td class="px-5 py-3.5 text-[11px]">Ustadzah Aminah</td>
                            <td class="px-5 py-3.5 text-[11px]">29 Nov 2026</td>
                        </tr>
                        <tr data-static-row data-kind="PELANGGARAN" data-class="X RPL 1" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Ahmad Raziqin</div><div class="text-[11px] text-slate-400">X RPL 1 &bull; Kampus Putra</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">PELANGGARAN</span></td>
                            <td class="px-5 py-3.5 text-slate-800 font-medium">Terlambat Kembali Jam Malam Kos (22:15 WIB)</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-rose-600">-25 Poin</td>
                            <td class="px-5 py-3.5 text-[11px]">Ust. Fikri Hasan (BK)</td>
                            <td class="px-5 py-3.5 text-[11px]">28 Nov 2026</td>
                        </tr>
                        <tr data-static-row data-kind="PELANGGARAN" data-class="XI TKJ 1" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Faris Dimas Hidayatullah</div><div class="text-[11px] text-slate-400">XI TKJ 1 &bull; Kampus Putra</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">PELANGGARAN</span></td>
                            <td class="px-5 py-3.5 text-slate-800 font-medium">Terlambat Tap Gerbang Pagi &gt; 15 Menit (Tanpa Piket)</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-rose-600">-10 Poin</td>
                            <td class="px-5 py-3.5 text-[11px]">Petugas Piket Pagi</td>
                            <td class="px-5 py-3.5 text-[11px]">27 Nov 2026</td>
                        </tr>
                        <tr data-static-row data-kind="PRESTASI" data-class="XII RPL 1" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Randi Pangalila Putra</div><div class="text-[11px] text-slate-400">XII RPL 1 &bull; Kampus Putra</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">PRESTASI</span></td>
                            <td class="px-5 py-3.5 text-slate-800 font-medium">Siswa Teladan Kehadiran Penuh 1 Semester (100%)</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-emerald-700">+30 Poin</td>
                            <td class="px-5 py-3.5 text-[11px]">Wali Kelas XII RPL 1</td>
                            <td class="px-5 py-3.5 text-[11px]">25 Nov 2026</td>
                        </tr>
                        <tr data-static-row data-kind="PELANGGARAN" data-class="XII TKJ 2" class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Bagus Setiawan</div><div class="text-[11px] text-slate-400">XII TKJ 2 &bull; Kampus Putra</div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">PELANGGARAN</span></td>
                            <td class="px-5 py-3.5 text-slate-800 font-medium">Tidak Hadir Pelajaran (Alpa Mapel Produktif 2 Sesi)</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-rose-600">-15 Poin</td>
                            <td class="px-5 py-3.5 text-[11px]">Budi Santoso, S.T</td>
                            <td class="px-5 py-3.5 text-[11px]">24 Nov 2026</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <p data-static-summary class="text-slate-500">Menampilkan 1 sampai 5 dari 6 total entri</p>
                <div class="flex items-center gap-1.5">
                    <button type="button" data-static-prev class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">Sebelumnya</button>
                    <button type="button" data-static-next class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">Selanjutnya</button>
                </div>
            </div>
        </div>

        <!-- Panel 2: Rekap Poin Per Siswa -->
        <div x-show="viewMode === 'rekap'" style="display: none;" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100">
                <h3 class="font-bold text-slate-800 text-sm md:text-base">Rekap Akumulasi Poin per Siswa</h3>
                <p class="text-xs text-slate-500 mt-0.5">Skor akhir poin siswa untuk evaluasi BK, beasiswa pesantren, dan rapor sikap.</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Nama Siswa &amp; Rombel</th>
                            <th class="px-5 py-3">Total Prestasi (+)</th>
                            <th class="px-5 py-3">Total Pelanggaran (-)</th>
                            <th class="px-5 py-3">Skor Bersih Poin</th>
                            <th class="px-5 py-3">Predikat &amp; Tindak Lanjut</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Muhammad Zaky Al-Faruq <span class="font-normal text-slate-400">(XII RPL 1)</span></td>
                            <td class="px-5 py-3.5 font-mono font-bold text-emerald-700">+95</td>
                            <td class="px-5 py-3.5 font-mono text-slate-500">0</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-emerald-700">+95 Poin</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Siswa Teladan</span></td>
                        </tr>
                        <tr class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Siti Nurhaliza <span class="font-normal text-slate-400">(XI TB 1)</span></td>
                            <td class="px-5 py-3.5 font-mono font-bold text-emerald-700">+65</td>
                            <td class="px-5 py-3.5 font-mono text-slate-500">0</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-emerald-700">+65 Poin</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Sangat Baik</span></td>
                        </tr>
                        <tr class="hover:bg-slate-50/70">
                            <td class="px-5 py-3.5 font-semibold text-slate-900">Ahmad Raziqin <span class="font-normal text-slate-400">(X RPL 1)</span></td>
                            <td class="px-5 py-3.5 font-mono text-emerald-700">+10</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-rose-600">-45</td>
                            <td class="px-5 py-3.5 font-mono font-bold text-rose-600">-35 Poin</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">Pembinaan Wali &amp; BK</span></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Panel 3: Master Katalog Bobot Poin -->
        <div x-show="viewMode === 'katalog'" style="display: none;" class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="bg-white rounded-lg border border-emerald-200/90 shadow-2xs p-5 space-y-3">
                <h3 class="font-bold text-emerald-800 text-sm">Katalog Poin Prestasi (+ Poin)</h3>
                <div class="divide-y divide-slate-100 text-xs">
                    <div class="py-2.5 flex justify-between"><span>Juara Lomba LKS / Nasional / Provinsi</span><span class="font-mono font-bold text-emerald-700">+50 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Tasmi' / Sertifikasi Tahfidz Minimal 3 Juz</span><span class="font-mono font-bold text-emerald-700">+40 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Kehadiran Penuh 100% Tanpa Alpa (1 Semester)</span><span class="font-mono font-bold text-emerald-700">+30 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Juara Lomba Tingkat Kabupaten / Sekolah</span><span class="font-mono font-bold text-emerald-700">+25 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Aktif Pengurus OSIS / Keamanan Pondok</span><span class="font-mono font-bold text-emerald-700">+15 Poin</span></div>
                </div>
            </div>
            <div class="bg-white rounded-lg border border-rose-200/90 shadow-2xs p-5 space-y-3">
                <h3 class="font-bold text-rose-800 text-sm">Katalog Poin Pelanggaran (- Poin)</h3>
                <div class="divide-y divide-slate-100 text-xs">
                    <div class="py-2.5 flex justify-between"><span>Terlambat Masuk Gerbang (&gt; Batas 07:00)</span><span class="font-mono font-bold text-rose-600">-10 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Alpa / Membolos Mata Pelajaran</span><span class="font-mono font-bold text-rose-600">-15 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Melanggar Jam Malam Asrama / Anak Kos</span><span class="font-mono font-bold text-rose-600">-25 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Keluar Sekolah / Pondok Tanpa Izin</span><span class="font-mono font-bold text-rose-600">-35 Poin</span></div>
                    <div class="py-2.5 flex justify-between"><span>Pelanggaran Berat Tata Tertib Sekolah</span><span class="font-mono font-bold text-rose-600">-50 Poin</span></div>
                </div>
            </div>
        </div>

        <!-- Modal Catat Prestasi -->
        <div x-show="showPrestasiModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showPrestasiModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-emerald-800 text-sm">Catat Prestasi Siswa (+ Poin)</h3>
                    <button type="button" @click="showPrestasiModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <form data-prestasi-form class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Siswa</label>
                        <input type="text" name="student_name" required placeholder="Contoh: Randi Pangalila Putra" class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kelas</label>
                            <select name="class_name" class="w-full border border-slate-200 rounded-md px-3 py-2">
                                <option>XII RPL 1</option>
                                <option>XI TKJ 1</option>
                                <option>XI TB 1</option>
                                <option>X RPL 1</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Poin Prestasi (+)</label>
                            <input type="number" name="points" value="30" min="5" max="100" class="w-full border border-slate-200 rounded-md px-3 py-2 font-mono font-bold text-emerald-700">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Judul / Bukti Prestasi</label>
                        <input type="text" name="title" required placeholder="Contoh: Juara 2 Lomba Desain Poster SMK" class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Pencatat / Pembina</label>
                        <input type="text" name="handler" value="Waka Kesiswaan" class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                        <button type="button" @click="showPrestasiModal = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                        <button type="submit" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-md font-semibold cursor-pointer">Simpan Prestasi</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Modal Catat Pelanggaran -->
        <div x-show="showPelanggaranModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showPelanggaranModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-rose-800 text-sm">Catat Pelanggaran Siswa (- Poin)</h3>
                    <button type="button" @click="showPelanggaranModal = false" class="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
                </div>
                <form data-pelanggaran-form class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Siswa</label>
                        <input type="text" name="student_name" required placeholder="Contoh: Bagus Setiawan" class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kelas</label>
                            <select name="class_name" class="w-full border border-slate-200 rounded-md px-3 py-2">
                                <option>XII TKJ 2</option>
                                <option>XI TKJ 1</option>
                                <option>X RPL 1</option>
                                <option>XI TB 1</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Pengurangan Poin (-)</label>
                            <input type="number" name="points" value="15" min="5" max="100" class="w-full border border-slate-200 rounded-md px-3 py-2 font-mono font-bold text-rose-600">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Jenis Pelanggaran</label>
                        <input type="text" name="title" required placeholder="Contoh: Tidak ikut KBM tanpa keterangan" class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Pembina / Guru BK</label>
                        <input type="text" name="handler" value="Guru BK &amp; Takzir" class="w-full border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="pt-3 border-t border-slate-100 flex justify-end gap-2">
                        <button type="button" @click="showPelanggaranModal = false" class="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                        <button type="submit" class="px-3.5 py-1.5 bg-rose-600 text-white rounded-md font-semibold cursor-pointer">Simpan Pelanggaran</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</x-app-shell>
