<x-app-shell
    title="Kalender Akademik"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Kalender Akademik'],
    ]"
>
    <div x-data="{ showAgendaModal: false, scopeType: 'ALL' }" @close-kalender-modal.window="showAgendaModal = false" class="space-y-6">
        <x-page-header
            variant="list"
            title="Kalender Akademik"
            description="Manajemen rentang tanggal agenda akademik, libur nasional, dan event khusus seperti PKL/Magang yang diterapkan pada semua kelas, jurusan, atau rombel tertentu."
        />

        <!-- 4 KPI Stat Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="TOTAL AGENDA AKTIF" value="7" unit="Event" subtitle="Tahun Ajaran 2026/2027" color="blue" valueSelector="kal-total">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </x-stat-card>
            <x-stat-card title="AGENDA PKL / MAGANG" value="2" unit="Program" subtitle="Berlaku per Jurusan / Rombel" color="emerald" valueSelector="kal-pkl">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
            </x-stat-card>
            <x-stat-card title="UJIAN & ASESMEN" value="2" unit="Periode" subtitle="UTS & UAS Semester Ganjil" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </x-stat-card>
            <x-stat-card title="PENGECUALIAN RFID" value="5" unit="Event" subtitle="Terhubung validasi tap gerbang" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
        </div>

        <!-- Tabel Manajemen Kalender Akademik (Static HTML + Filter + Pagination) -->
        <div id="kalender-static-table" data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Agenda &amp; Pengaturan Target Kalender Akademik</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Atur rentang tanggal kegiatan serta cakupan sasaran kelas, jurusan, atau rombel spesifik.</p>
                </div>

                <div class="flex items-center gap-2 sm:gap-2.5 flex-wrap w-full lg:w-auto">
                    <div class="relative w-full sm:w-52">
                        <input type="text" data-static-search placeholder="Cari agenda, jurusan, kelas..." class="bg-slate-50 border border-slate-200 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 w-full" />
                        <svg class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                    <select data-static-filter="category" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Kategori</option>
                        <option value="PKL">PKL / Magang</option>
                        <option value="EXAM">Ujian / Asesmen</option>
                        <option value="HOLIDAY">Libur Sekolah</option>
                        <option value="EVENT">Kegiatan Sekolah</option>
                    </select>
                    <select data-static-filter="scope" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Sasaran</option>
                        <option value="ALL">Semua Kelas</option>
                        <option value="JURUSAN">Per Jurusan</option>
                        <option value="TINGKAT">Per Tingkat</option>
                        <option value="ROMBEL">Rombel Spesifik</option>
                    </select>
                    <button type="button" @click="showAgendaModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                        + Tambah Agenda
                    </button>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Agenda &amp; Dampak Presensi</th>
                            <th class="px-5 py-3">Rentang Tanggal</th>
                            <th class="px-5 py-3">Target Kelas / Jurusan / Rombel</th>
                            <th class="px-5 py-3">Kategori</th>
                            <th class="px-5 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-category="PKL" data-scope="JURUSAN" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5">
                                <div class="font-semibold text-slate-900">Praktik Kerja Lapangan (PKL / Magang) Industri TI</div>
                                <div class="text-[11px] text-emerald-700 mt-0.5 font-medium">Dampak: Bebas Tap Gerbang (Otomatis Status Magang)</div>
                            </td>
                            <td class="px-5 py-3.5 font-mono text-slate-700 text-[11px] whitespace-nowrap">2026-12-01 s.d. 2027-02-28</td>
                            <td class="px-5 py-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">Jurusan: XII RPL &amp; XII TKJ</span></td>
                            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">PKL / Magang</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-remove-row class="text-rose-600 hover:text-rose-800 font-semibold text-xs cursor-pointer">Hapus</button></td>
                        </tr>
                        <tr data-static-row data-category="PKL" data-scope="ROMBEL" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5">
                                <div class="font-semibold text-slate-900">Magang Konveksi &amp; Garmen Gelombang 1</div>
                                <div class="text-[11px] text-emerald-700 mt-0.5 font-medium">Dampak: Bebas Tap Gerbang (Khusus Rombel Terpilih)</div>
                            </td>
                            <td class="px-5 py-3.5 font-mono text-slate-700 text-[11px] whitespace-nowrap">2026-12-07 s.d. 2027-01-31</td>
                            <td class="px-5 py-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">Rombel: XI TB 1 (Kampus Putri)</span></td>
                            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">PKL / Magang</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-remove-row class="text-rose-600 hover:text-rose-800 font-semibold text-xs cursor-pointer">Hapus</button></td>
                        </tr>
                        <tr data-static-row data-category="EXAM" data-scope="ALL" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5">
                                <div class="font-semibold text-slate-900">Asesmen Sumatif Akhir Semester (UAS) Ganjil</div>
                                <div class="text-[11px] text-slate-500 mt-0.5">Dampak: Hari Efektif Ujian (Wajib Tap RFID Pagi)</div>
                            </td>
                            <td class="px-5 py-3.5 font-mono text-slate-700 text-[11px] whitespace-nowrap">2026-12-01 s.d. 2026-12-10</td>
                            <td class="px-5 py-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">Semua Kelas &amp; Jurusan</span></td>
                            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded text-[11px] font-semibold border bg-purple-50 text-purple-700 border-purple-200">Ujian / Asesmen</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-remove-row class="text-rose-600 hover:text-rose-800 font-semibold text-xs cursor-pointer">Hapus</button></td>
                        </tr>
                        <tr data-static-row data-category="EVENT" data-scope="TINGKAT" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5">
                                <div class="font-semibold text-slate-900">Pekan Lomba Kompetensi Siswa (LKS) &amp; Kunjungan Industri</div>
                                <div class="text-[11px] text-slate-500 mt-0.5">Dampak: Dispensasi KBM Siswa Kelas XI</div>
                            </td>
                            <td class="px-5 py-3.5 font-mono text-slate-700 text-[11px] whitespace-nowrap">2026-10-20 s.d. 2026-10-24</td>
                            <td class="px-5 py-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">Seluruh Tingkat Kelas XI</span></td>
                            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded text-[11px] font-semibold border bg-blue-50 text-blue-700 border-blue-200">Kegiatan Sekolah</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-remove-row class="text-rose-600 hover:text-rose-800 font-semibold text-xs cursor-pointer">Hapus</button></td>
                        </tr>
                        <tr data-static-row data-category="HOLIDAY" data-scope="ALL" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5">
                                <div class="font-semibold text-slate-900">Libur Nasional &amp; Cuti Bersama Semester Ganjil</div>
                                <div class="text-[11px] text-rose-700 mt-0.5 font-medium">Dampak: Libur (Bebas Alpa Otomatis)</div>
                            </td>
                            <td class="px-5 py-3.5 font-mono text-slate-700 text-[11px] whitespace-nowrap">2026-12-25 s.d. 2027-01-02</td>
                            <td class="px-5 py-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">Semua Kelas &amp; Jurusan</span></td>
                            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded text-[11px] font-semibold border bg-rose-50 text-rose-700 border-rose-200">Libur Sekolah</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-remove-row class="text-rose-600 hover:text-rose-800 font-semibold text-xs cursor-pointer">Hapus</button></td>
                        </tr>
                        <tr data-static-row data-category="EVENT" data-scope="ALL" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5">
                                <div class="font-semibold text-slate-900">Pembagian Rapor Semester Ganjil (Bersama Wali)</div>
                                <div class="text-[11px] text-slate-500 mt-0.5">Dampak: Penutupan Rekap Kehadiran Mapel</div>
                            </td>
                            <td class="px-5 py-3.5 font-mono text-slate-700 text-[11px] whitespace-nowrap">2026-12-18 s.d. 2026-12-18</td>
                            <td class="px-5 py-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">Semua Kelas &amp; Jurusan</span></td>
                            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded text-[11px] font-semibold border bg-blue-50 text-blue-700 border-blue-200">Kegiatan Sekolah</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-remove-row class="text-rose-600 hover:text-rose-800 font-semibold text-xs cursor-pointer">Hapus</button></td>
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

        <!-- Modal Tambah Agenda Akademik dengan Target Kelas/Jurusan/Rombel -->
        <div x-show="showAgendaModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showAgendaModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Agenda &amp; Target Kalender Akademik</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5">Tentukan rentang tanggal serta kelas/jurusan/rombel yang terkena agenda ini.</p>
                    </div>
                    <button type="button" @click="showAgendaModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>

                <form data-kalender-form class="space-y-3.5 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Judul Agenda / Event</label>
                        <input type="text" name="title" required placeholder="Contoh: Magang Industri Gelombang 2" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-emerald-500">
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kategori Event</label>
                            <select name="category" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option value="PKL">PKL / Magang</option>
                                <option value="EXAM">Ujian / Asesmen</option>
                                <option value="HOLIDAY">Libur Sekolah / Nasional</option>
                                <option value="EVENT">Kegiatan Sekolah</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Dampak ke Presensi RFID</label>
                            <select name="impact" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option value="Dampak: Bebas Tap Gerbang (Otomatis PKL/Magang)">Bebas Tap Gerbang (PKL/Magang)</option>
                                <option value="Dampak: Libur Sekolah (Bebas Alpa Otomatis)">Libur (Bebas Alpa Otomatis)</option>
                                <option value="Dampak: Hari Efektif Ujian (Wajib Tap Pagi)">Hari Efektif (Tetap Wajib Tap)</option>
                            </select>
                        </div>
                    </div>

                    <!-- Rentang Tanggal -->
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Dari Tanggal</label>
                            <input type="date" name="start_date" required value="2026-12-07" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Sampai Tanggal</label>
                            <input type="date" name="end_date" required value="2027-02-28" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>

                    <!-- Scope Penerapan: Semua Kelas / Semua Jurusan / Tingkat / Satu Rombel -->
                    <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Terapkan Agenda Pada</label>
                            <select name="scope_type" x-model="scopeType" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-medium">
                                <option value="ALL">Semua Kelas &amp; Semua Jurusan</option>
                                <option value="JURUSAN">Semua Kelas pada Jurusan Tertentu</option>
                                <option value="TINGKAT">Tingkat Kelas Tertentu (X / XI / XII)</option>
                                <option value="ROMBEL">Pilih Satu / Beberapa Rombel Spesifik</option>
                            </select>
                        </div>

                        <div x-show="scopeType === 'JURUSAN'" class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="majors[]" value="RPL" checked class="rounded text-emerald-600">
                                <span>Jurusan RPL</span>
                            </label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="majors[]" value="TKJ" class="rounded text-emerald-600">
                                <span>Jurusan TKJ</span>
                            </label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="majors[]" value="TB" class="rounded text-emerald-600">
                                <span>Tata Busana</span>
                            </label>
                        </div>

                        <div x-show="scopeType === 'TINGKAT'" class="pt-1">
                            <select name="grade_level" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option value="Kelas X">Seluruh Kelas X</option>
                                <option value="Kelas XI">Seluruh Kelas XI</option>
                                <option value="Kelas XII" selected>Seluruh Kelas XII</option>
                            </select>
                        </div>

                        <div x-show="scopeType === 'ROMBEL'" class="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="rombels[]" value="X RPL 1" class="rounded text-emerald-600">
                                <span>X RPL 1</span>
                            </label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="rombels[]" value="XI RPL 1" class="rounded text-emerald-600">
                                <span>XI RPL 1</span>
                            </label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="rombels[]" value="XII RPL 1" checked class="rounded text-emerald-600">
                                <span>XII RPL 1</span>
                            </label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="rombels[]" value="XI TKJ 2" class="rounded text-emerald-600">
                                <span>XI TKJ 2</span>
                            </label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="rombels[]" value="XI TB 1" class="rounded text-emerald-600">
                                <span>XI TB 1</span>
                            </label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white cursor-pointer">
                                <input type="checkbox" name="rombels[]" value="XII TB 1" class="rounded text-emerald-600">
                                <span>XII TB 1</span>
                            </label>
                        </div>
                    </div>

                    <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" @click="showAgendaModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                        <button type="submit" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Agenda</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</x-app-shell>
