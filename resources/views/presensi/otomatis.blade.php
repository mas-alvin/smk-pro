<x-app-shell
    title="Presensi Otomatis"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi', 'href' => route('presensi.index')],
        ['label' => 'Presensi Otomatis'],
    ]"
>
    <div x-data="{ showAutoModal: false, startDate: '2026-12-01', endDate: '2026-12-31' }" @close-otomatis-modal.window="showAutoModal = false" class="space-y-6">
        <x-page-header
            variant="list"
            title="Presensi Otomatis (Jadwal Khusus)"
            description="Atur pengecualian presensi otomatis bagi siswa dengan tugas khusus pesantren (seperti piket dapur atau piket kebersihan) pada hari dan rentang tanggal tertentu — kosongkan tanggal agar berlaku terus-menerus."
        />

        <!-- 4 KPI Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="ATURAN OTOMATIS AKTIF" value="6" unit="Aturan" subtitle="Berlaku untuk jadwal piket" color="emerald" valueSelector="auto-rules">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
            </x-stat-card>
            <x-stat-card title="SISWA TERJADWAL KHUSUS" value="11" unit="Siswa" subtitle="Piket Dapur, Masjid, Keamanan" color="blue">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="BERLAKU TERUS-MENERUS" value="3" unit="Aturan" subtitle="Tanpa batas tanggal akhir" color="purple" valueSelector="auto-forever">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </x-stat-card>
            <x-stat-card title="TERCATAT OTOMATIS HARI INI" value="5" unit="Presensi" subtitle="Bebas penalti terlambat" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
        </div>

        <!-- Static HTML Table Rules -->
        <div id="otomatis-static-table" data-static-table data-per-page="5" class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Daftar Aturan Presensi Otomatis Siswa</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Siswa yang terdaftar di sini otomatis tercetak Hadir pada hari terpilih meski belum sempat tap gerbang tepat waktu.</p>
                </div>

                <div class="flex items-center gap-2 sm:gap-2.5 flex-wrap w-full lg:w-auto">
                    <div class="relative w-full sm:w-52">
                        <input type="text" data-static-search placeholder="Cari nama siswa, piket..." class="bg-slate-50 border border-slate-200 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 w-full" />
                        <svg class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                    <select data-static-filter="days" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Hari</option>
                        <option value="Senin">Senin</option>
                        <option value="Selasa">Selasa</option>
                        <option value="Rabu">Rabu</option>
                        <option value="Kamis">Kamis</option>
                        <option value="Jumat">Jumat</option>
                        <option value="Sabtu">Sabtu</option>
                    </select>
                    <select data-static-filter="period" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Masa Berlaku</option>
                        <option value="FOREVER">Terus-Menerus</option>
                        <option value="RANGE">Rentang Tanggal</option>
                    </select>
                    <button type="button" @click="showAutoModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                        + Tambah Presensi Otomatis
                    </button>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Siswa &amp; Rombel</th>
                            <th class="px-5 py-3">Kejadian / Tugas Khusus</th>
                            <th class="px-5 py-3">Hari Berlaku</th>
                            <th class="px-5 py-3">Rentang Tanggal</th>
                            <th class="px-5 py-3">Perlakuan Status</th>
                            <th class="px-5 py-3 text-right">Status Aturan</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr data-static-row data-period="RANGE" data-days="Senin,Kamis" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Faris Dimas Hidayatullah</div><div class="text-[11px] text-slate-400">NIS 2024005 &bull; XI TKJ 1 &bull; Anak Kos</div></td>
                            <td class="px-5 py-3.5 text-slate-700 font-medium">Piket Dapur Pesantren (Sesi Masak Pagi)</td>
                            <td class="px-5 py-3.5"><div class="flex flex-wrap gap-1"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Senin</span><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Kamis</span></div></td>
                            <td class="px-5 py-3.5 font-mono text-[11px] text-slate-700">2026-12-01 s.d. 2026-12-31</td>
                            <td class="px-5 py-3.5 text-[11px] text-emerald-700 font-semibold">Hadir Otomatis (Bebas Telat Pagi)</td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-toggle-auto-status data-active="1" class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer">Aktif</button></td>
                        </tr>
                        <tr data-static-row data-period="FOREVER" data-days="Selasa,Jumat" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Muhammad Ilham</div><div class="text-[11px] text-slate-400">NIS 20260102 &bull; X TKJ 1 &bull; Asrama</div></td>
                            <td class="px-5 py-3.5 text-slate-700 font-medium">Piket Dapur &amp; Distribusi Sarapan Santri</td>
                            <td class="px-5 py-3.5"><div class="flex flex-wrap gap-1"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Selasa</span><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Jumat</span></div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Terus-Menerus (Tanpa Batas)</span></td>
                            <td class="px-5 py-3.5 text-[11px] text-emerald-700 font-semibold">Hadir Otomatis (07:00 WIB)</td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-toggle-auto-status data-active="1" class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer">Aktif</button></td>
                        </tr>
                        <tr data-static-row data-period="FOREVER" data-days="Senin,Selasa,Rabu,Kamis,Jumat,Sabtu" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Salsa Bila Ramadhani</div><div class="text-[11px] text-slate-400">NIS 2024002 &bull; XI TKJ 2 &bull; Asrama Putri</div></td>
                            <td class="px-5 py-3.5 text-slate-700 font-medium">Piket Kebersihan Masjid &amp; Aula Putri</td>
                            <td class="px-5 py-3.5"><div class="flex flex-wrap gap-1"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Senin–Sabtu</span></div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Terus-Menerus (Tanpa Batas)</span></td>
                            <td class="px-5 py-3.5 text-[11px] text-emerald-700 font-semibold">Dispensasi Piket Pesantren (06:30–07:45)</td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-toggle-auto-status data-active="1" class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer">Aktif</button></td>
                        </tr>
                        <tr data-static-row data-period="RANGE" data-days="Rabu,Sabtu" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Ahmad Raziqin</div><div class="text-[11px] text-slate-400">NIS 2024014 &bull; X RPL 1 &bull; Asrama</div></td>
                            <td class="px-5 py-3.5 text-slate-700 font-medium">Piket Penerima Tamu Pondok</td>
                            <td class="px-5 py-3.5"><div class="flex flex-wrap gap-1"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Rabu</span><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Sabtu</span></div></td>
                            <td class="px-5 py-3.5 font-mono text-[11px] text-slate-700">2026-11-15 s.d. 2026-12-20</td>
                            <td class="px-5 py-3.5 text-[11px] text-emerald-700 font-semibold">Hadir Otomatis (Bebas Telat Pagi)</td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-toggle-auto-status data-active="1" class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer">Aktif</button></td>
                        </tr>
                        <tr data-static-row data-period="FOREVER" data-days="Senin" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Randi Pangalila Putra</div><div class="text-[11px] text-slate-400">NIS 2024001 &bull; XII RPL 1 &bull; OSIS</div></td>
                            <td class="px-5 py-3.5 text-slate-700 font-medium">Petugas Persiapan Upacara &amp; Sound System</td>
                            <td class="px-5 py-3.5"><div class="flex flex-wrap gap-1"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Senin</span></div></td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Terus-Menerus (Tanpa Batas)</span></td>
                            <td class="px-5 py-3.5 text-[11px] text-emerald-700 font-semibold">Hadir Otomatis (Bebas Telat Pagi)</td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-toggle-auto-status data-active="1" class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer">Aktif</button></td>
                        </tr>
                        <tr data-static-row data-period="RANGE" data-days="Jumat" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">Aisyah Putri Azzahra</div><div class="text-[11px] text-slate-400">NIS 2024004 &bull; X TB 1 &bull; Anak Kos</div></td>
                            <td class="px-5 py-3.5 text-slate-700 font-medium">Piket Koperasi Sekolah Sesi Pagi</td>
                            <td class="px-5 py-3.5"><div class="flex flex-wrap gap-1"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">Jumat</span></div></td>
                            <td class="px-5 py-3.5 font-mono text-[11px] text-slate-700">2026-12-01 s.d. 2027-01-15</td>
                            <td class="px-5 py-3.5 text-[11px] text-slate-500 font-semibold">Nonaktif Sementara</td>
                            <td class="px-5 py-3.5 text-right"><button type="button" data-toggle-auto-status data-active="0" class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-slate-100 text-slate-600 border-slate-200 cursor-pointer">Nonaktif</button></td>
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

        <!-- Modal Tambah Aturan Presensi Otomatis -->
        <div x-show="showAutoModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showAutoModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Presensi Otomatis Siswa</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5">Kosongkan tanggal mulai &amp; selesai agar presensi otomatis berlaku terus-menerus.</p>
                    </div>
                    <button type="button" @click="showAutoModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>

                <form data-otomatis-form class="space-y-3.5 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Pilih / Ketik Nama Siswa</label>
                        <input type="text" name="student_name" list="auto-student-list" required placeholder="Pilih atau ketik nama siswa..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-emerald-500">
                        <datalist id="auto-student-list">
                            <option value="Randi Pangalila Putra (XII RPL 1)">
                            <option value="Salsa Bila Ramadhani (XI TKJ 2)">
                            <option value="Muhammad Zaky Al-Faruq (XII RPL 1)">
                            <option value="Faris Dimas Hidayatullah (XI TKJ 1)">
                            <option value="Muhammad Ilham (X TKJ 1)">
                            <option value="Siti Nurhaliza (XI TB 1)">
                        </datalist>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kejadian / Alasan Khusus</label>
                            <select name="activity" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Piket Dapur Pesantren</option>
                                <option>Piket Kebersihan Pondok / Masjid</option>
                                <option>Piket Keamanan / Penerima Tamu</option>
                                <option>Petugas Upacara / OSIS</option>
                                <option>Tugas Khusus Pesantren</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Perlakuan Status</label>
                            <select name="status_effect" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Hadir Otomatis (Bebas Telat Pagi)</option>
                                <option>Dispensasi Piket Pesantren (06:30–08:00)</option>
                            </select>
                        </div>
                    </div>

                    <!-- Pilih Hari -->
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1.5">Pilih Hari Berlaku</label>
                        <div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                            @foreach(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as $day)
                                <label class="flex items-center justify-center gap-1 p-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-emerald-50 cursor-pointer text-[11px] font-medium">
                                    <input type="checkbox" name="days[]" value="{{ $day }}" @if($day === 'Senin') checked @endif class="rounded text-emerald-600">
                                    <span>{{ substr($day, 0, 3) }}</span>
                                </label>
                            @endforeach
                        </div>
                    </div>

                    <!-- Rentang Tanggal (Opsional - kosong = Terus-Menerus) -->
                    <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="font-semibold text-slate-700">Rentang Tanggal (Opsional)</span>
                            <button type="button" @click="startDate = ''; endDate = ''" class="text-[11px] font-semibold text-purple-700 hover:text-purple-900 cursor-pointer">
                                Kosongkan (Berlaku Terus-Menerus)
                            </button>
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-[11px] text-slate-500 mb-1">Dari Tanggal</label>
                                <input type="date" name="start_date" x-model="startDate" class="w-full bg-white border border-slate-200 rounded-md px-3 py-1.5">
                            </div>
                            <div>
                                <label class="block text-[11px] text-slate-500 mb-1">Sampai Tanggal</label>
                                <input type="date" name="end_date" x-model="endDate" class="w-full bg-white border border-slate-200 rounded-md px-3 py-1.5">
                            </div>
                        </div>
                        <p class="text-[11px] font-semibold" :class="(!startDate && !endDate) ? 'text-purple-700' : 'text-emerald-700'" x-text="(!startDate && !endDate) ? 'Mode Aktif: Berlaku Terus-Menerus setiap hari terpilih tanpa tanggal berakhir.' : 'Mode Aktif: Berlaku pada rentang tanggal yang ditentukan.'"></p>
                    </div>

                    <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
                        <button type="button" @click="showAutoModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                        <button type="submit" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Aturan Otomatis</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</x-app-shell>
